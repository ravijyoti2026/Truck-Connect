import type { Express } from "express";
import type { Server } from "http";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { loads, profiles } from "@shared/schema";
import { db } from "./db";
import multer from "multer";
import path from "path";
import fs from "fs";
import { sendApprovalEmail, sendRejectionEmail } from "./email";

// Admin email whitelist - only these emails can access admin features
const ADMIN_EMAILS = ['ravikaushal4711@gmail.com'];

function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase());
}

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const fileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage: fileStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only JPG, PNG, and PDF are allowed."));
    }
  },
});

// Test user ID for seeding
const TEST_SHIPPER_ID = "test-shipper-001";

async function seedDatabase() {
  const existingLoads = await storage.getLoads();
  if (existingLoads.length === 0) {
    // Insert test loads with sample data
    await db.insert(loads).values([
      {
        shipperId: TEST_SHIPPER_ID,
        origin: "Vancouver, BC, Canada",
        destination: "Seattle, WA, USA",
        cargoDetails: "Electronics - 50 boxes, fragile",
        weight: 2500,
        price: "1500",
        status: "posted",
      },
      {
        shipperId: TEST_SHIPPER_ID,
        origin: "Toronto, ON, Canada",
        destination: "Detroit, MI, USA",
        cargoDetails: "Auto parts - 100 cartons",
        weight: 5000,
        price: "2200",
        status: "posted",
      },
      {
        shipperId: TEST_SHIPPER_ID,
        origin: "Montreal, QC, Canada",
        destination: "Boston, MA, USA",
        cargoDetails: "Medical supplies - refrigerated",
        weight: 1800,
        price: "1800",
        status: "posted",
      },
    ]);
    console.log("Database seeded with test loads");
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth setup
  await setupAuth(app);
  registerAuthRoutes(app);
  
  // Seed database on startup (disabled - users create their own data after login)
  // await seedDatabase();

  // Profile Routes
  app.get(api.profiles.get.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    const userId = (req.user as any).claims.sub;
    let profile = await storage.getProfile(userId);
    if (!profile) return res.status(404).json({ message: "Profile not found" });
    
    // Auto-verify pending profiles when approval is disabled
    if (profile.verificationStatus === 'pending') {
      const approvalFlag = await storage.getFeatureFlag('require_approval');
      const requireApproval = approvalFlag?.enabled ?? false;
      if (!requireApproval) {
        profile = await storage.updateProfileById(profile.id, { verificationStatus: 'verified' });
      }
    }
    
    res.json(profile);
  });

  app.post(api.profiles.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    try {
      const userId = (req.user as any).claims.sub;
      const input = api.profiles.create.input.parse({ ...req.body, userId }); // Ensure userId is set from auth
      
      // Server-side validation: Shippers must provide first and last name
      if (input.role === 'shipper') {
        if (!input.firstName || !input.firstName.trim()) {
          return res.status(400).json({ message: "First name is required for shippers", field: "firstName" });
        }
        if (!input.lastName || !input.lastName.trim()) {
          return res.status(400).json({ message: "Last name is required for shippers", field: "lastName" });
        }
      }
      
      // Check if approval is required (feature flag)
      const approvalFlag = await storage.getFeatureFlag('require_approval');
      const requireApproval = approvalFlag?.enabled ?? false;
      
      // If approval not required, auto-verify the user
      const profileData = requireApproval ? input : { ...input, verificationStatus: 'verified' as const };
      
      const profile = await storage.createProfile(profileData);
      res.status(201).json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // Haversine distance calculation in miles
  function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 3959; // Earth radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // Load Routes
  app.get(api.loads.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const status = req.query.status as string | undefined;
    const role = req.query.role as 'shipper' | 'driver' | undefined;
    const userId = (req.user as any).claims.sub;
    
    // Location-based filtering params
    const originLat = req.query.originLat ? parseFloat(req.query.originLat as string) : undefined;
    const originLng = req.query.originLng ? parseFloat(req.query.originLng as string) : undefined;
    const destinationLat = req.query.destinationLat ? parseFloat(req.query.destinationLat as string) : undefined;
    const destinationLng = req.query.destinationLng ? parseFloat(req.query.destinationLng as string) : undefined;
    const radiusMiles = req.query.radiusMiles ? parseFloat(req.query.radiusMiles as string) : 100;
    const truckType = req.query.truckType as string | undefined;
    
    let result;
    if (role === 'shipper') {
        result = await storage.getLoads({ role: 'shipper', userId });
    } else if (role === 'driver') {
         // For drivers: return posted loads (available) + loads assigned to them
         const allLoads = await storage.getLoads();
         result = allLoads.filter(l => l.status === 'posted' || l.driverId === userId);
         
         // Apply location filter if provided
         if (originLat !== undefined && originLng !== undefined) {
           result = result.filter(load => {
             if (!load.originLat || !load.originLng) return true; // Include loads without coordinates
             const distance = haversineDistance(
               originLat, originLng,
               parseFloat(load.originLat), parseFloat(load.originLng)
             );
             return distance <= radiusMiles;
           });
         }
         
         if (destinationLat !== undefined && destinationLng !== undefined) {
           result = result.filter(load => {
             if (!load.destinationLat || !load.destinationLng) return true;
             const distance = haversineDistance(
               destinationLat, destinationLng,
               parseFloat(load.destinationLat), parseFloat(load.destinationLng)
             );
             return distance <= radiusMiles;
           });
         }
         
         // Filter by truck type if provided
         if (truckType) {
           result = result.filter(load => load.truckType === truckType);
         }
    } else {
        result = await storage.getLoads({ status });
    }
    
    res.json(result);
  });

  app.get(api.loads.get.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    const load = await storage.getLoad(Number(req.params.id));
    if (!load) return res.status(404).json({ message: "Load not found" });
    res.json(load);
  });

  app.post(api.loads.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    try {
      const userId = (req.user as any).claims.sub;
      // Omit shipperId from body validation since we get it from session
      const bodySchema = api.loads.create.input.omit({ shipperId: true }).extend({
        weight: z.coerce.number(),
        price: z.coerce.string(),
        originLat: z.coerce.string().optional(),
        originLng: z.coerce.string().optional(),
        destinationLat: z.coerce.string().optional(),
        destinationLng: z.coerce.string().optional(),
      });
      const input = bodySchema.parse(req.body);
      const load = await storage.createLoad({ ...input, shipperId: userId });
      res.status(201).json(load);
    } catch (err) {
        console.error("Load creation error:", err);
      if (err instanceof z.ZodError) {
        return res.status(400).json(err.errors);
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch(api.loads.update.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    try {
      const input = api.loads.update.input.parse(req.body);
      const load = await storage.updateLoad(Number(req.params.id), input);
      res.json(load);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // Document Routes
  app.get(api.documents.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    const userId = (req.user as any).claims.sub;
    const docs = await storage.getDocuments(userId);
    res.json(docs);
  });

  app.post(api.documents.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    try {
      const userId = (req.user as any).claims.sub;
      const input = api.documents.create.input.parse({ ...req.body, userId });
      const doc = await storage.createDocument(input);
      res.status(201).json(doc);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.documents.delete.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    await storage.deleteDocument(Number(req.params.id));
    res.status(204).send();
  });

  // Transaction Routes
  app.get(api.transactions.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    const userId = (req.user as any).claims.sub;
    const transactions = await storage.getTransactions(userId);
    res.json(transactions);
  });

  app.post(api.transactions.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    try {
      const userId = (req.user as any).claims.sub;
      const input = api.transactions.create.input.parse(req.body);
      
      const load = await storage.getLoad(input.loadId);
      if (!load) return res.status(404).json({ message: "Load not found" });

      const amount = parseFloat(input.amount);
      const commission = amount * 0.15;
      const netAmount = amount - commission;

      const transaction = await storage.createTransaction({
        ...input,
        shipperId: load.shipperId,
        driverId: load.driverId!,
        commission: commission.toString(),
        netAmount: netAmount.toString(),
        status: "completed",
      });

      // Update load payment status
      await storage.updateLoad(input.loadId, { paymentStatus: "paid" });

      res.status(201).json(transaction);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.patch(api.profiles.updatePayment.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    try {
      const userId = (req.user as any).claims.sub;
      const input = api.profiles.updatePayment.input.parse(req.body);
      const profile = await storage.updateProfile(userId, input);
      res.json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // Platform Stats Route (for platform owner to see commission earnings)
  app.get(api.platform.stats.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const allTransactions = await storage.getAllTransactions();
    
    const totalVolume = allTransactions.reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const totalCommission = allTransactions.reduce((sum, t) => sum + parseFloat(t.commission), 0);
    
    res.json({
      totalTransactions: allTransactions.length,
      totalVolume,
      totalCommission,
      transactions: allTransactions,
    });
  });

  // Auth middleware for file uploads (must run before multer)
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    next();
  };

  // File Upload Route for documents - auth check BEFORE multer
  app.post("/api/documents/upload", requireAuth, (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err) {
        // Handle multer errors
        if (err.message.includes("Invalid file type")) {
          return res.status(400).json({ message: err.message });
        }
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ message: "File too large. Maximum size is 10MB" });
        }
        return res.status(400).json({ message: err.message || "File upload error" });
      }
      next();
    });
  }, async (req, res) => {
    try {
      const userId = (req.user as any).claims.sub;
      const file = req.file;
      const documentType = req.body.type as "business_license" | "driving_license" | "company_info" | "insurance";
      
      if (!file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      if (!documentType) {
        return res.status(400).json({ message: "Document type is required" });
      }
      
      const validTypes = ["business_license", "driving_license", "company_info", "insurance"];
      if (!validTypes.includes(documentType)) {
        return res.status(400).json({ message: "Invalid document type" });
      }
      
      // Create document record
      const doc = await storage.createDocument({
        userId,
        type: documentType,
        url: `/uploads/${file.filename}`,
        fileName: file.originalname,
      });
      
      res.status(201).json(doc);
    } catch (err) {
      console.error("Document upload error:", err);
      res.status(500).json({ message: "Failed to upload document" });
    }
  });

  // Serve uploaded files statically
  app.use("/uploads", (req, res, next) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    next();
  }, (await import("express")).static(uploadDir));

  // Admin Routes - List pending applications
  app.get("/api/admin/pending", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const userId = (req.user as any).claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user || !user.isAdmin || !isAdminEmail(user.email)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const pendingProfiles = await storage.getPendingProfiles();
    
    // Get documents for each pending profile
    const profilesWithDocs = await Promise.all(
      pendingProfiles.map(async (p) => {
        const docs = await storage.getDocuments(p.userId);
        return { ...p, documents: docs };
      })
    );
    
    res.json(profilesWithDocs);
  });

  // Admin Routes - Approve application
  app.post("/api/admin/approve/:profileId", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const userId = (req.user as any).claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user || !user.isAdmin || !isAdminEmail(user.email)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const profileId = parseInt(req.params.profileId);
    if (isNaN(profileId)) {
      return res.status(400).json({ message: "Invalid profile ID" });
    }
    
    const targetProfile = await storage.getProfileById(profileId);
    
    if (!targetProfile) {
      return res.status(404).json({ message: "Profile not found" });
    }
    
    if (targetProfile.verificationStatus !== 'pending') {
      return res.status(400).json({ message: "Application is not pending" });
    }
    
    // Update profile status
    const updatedProfile = await storage.updateProfileById(profileId, {
      verificationStatus: "verified"
    });
    
    // Send approval email (log failure but don't fail the request)
    if (targetProfile.email) {
      const emailSent = await sendApprovalEmail(targetProfile.email, targetProfile.companyName);
      if (!emailSent) {
        console.error(`Failed to send approval email to ${targetProfile.email}`);
      }
    }
    
    res.json(updatedProfile);
  });

  // Admin Routes - Reject application
  app.post("/api/admin/reject/:profileId", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const userId = (req.user as any).claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user || !user.isAdmin || !isAdminEmail(user.email)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const profileId = parseInt(req.params.profileId);
    if (isNaN(profileId)) {
      return res.status(400).json({ message: "Invalid profile ID" });
    }
    
    const targetProfile = await storage.getProfileById(profileId);
    
    if (!targetProfile) {
      return res.status(404).json({ message: "Profile not found" });
    }
    
    if (targetProfile.verificationStatus !== 'pending') {
      return res.status(400).json({ message: "Application is not pending" });
    }
    
    const reason = req.body.reason as string | undefined;
    
    // Update profile status
    const updatedProfile = await storage.updateProfileById(profileId, {
      verificationStatus: "rejected"
    });
    
    // Send rejection email (log failure but don't fail the request)
    if (targetProfile.email) {
      const emailSent = await sendRejectionEmail(targetProfile.email, targetProfile.companyName, reason);
      if (!emailSent) {
        console.error(`Failed to send rejection email to ${targetProfile.email}`);
      }
    }
    
    res.json(updatedProfile);
  });

  // Admin Routes - Get feature flags
  app.get("/api/admin/feature-flags", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const userId = (req.user as any).claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user || !user.isAdmin || !isAdminEmail(user.email)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const requireApproval = await storage.getFeatureFlag('require_approval');
    res.json({
      require_approval: requireApproval?.enabled ?? false
    });
  });

  // Admin Routes - Toggle feature flag
  app.post("/api/admin/feature-flags/:key", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const userId = (req.user as any).claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user || !user.isAdmin || !isAdminEmail(user.email)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const { key } = req.params;
    const { enabled } = req.body;
    
    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ message: "enabled must be a boolean" });
    }
    
    const allowedFlags = ['require_approval'];
    if (!allowedFlags.includes(key)) {
      return res.status(400).json({ message: "Invalid feature flag" });
    }
    
    const flag = await storage.setFeatureFlag(key, enabled);
    res.json(flag);
  });

  // Admin Routes - Get all profiles
  app.get("/api/admin/profiles", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const userId = (req.user as any).claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user || !user.isAdmin || !isAdminEmail(user.email)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const allProfiles = await storage.getAllProfiles();
    res.json(allProfiles);
  });

  // Admin Routes - Get all loads
  app.get("/api/admin/loads", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const userId = (req.user as any).claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user || !user.isAdmin || !isAdminEmail(user.email)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const allLoads = await storage.getLoads();
    res.json(allLoads);
  });

  // Admin Routes - Get all transactions
  app.get("/api/admin/transactions", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const userId = (req.user as any).claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user || !user.isAdmin || !isAdminEmail(user.email)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const allTransactions = await storage.getAllTransactions();
    res.json(allTransactions);
  });

  app.get("/api/admin/documents", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    const userId = (req.user as any).claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user || !user.isAdmin || !isAdminEmail(user.email)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const allDocuments = await storage.getAllDocuments();
    res.json(allDocuments);
  });

  return httpServer;
}
