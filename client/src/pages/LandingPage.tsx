import { Button } from "@/components/ui/button";
import { Truck, ShieldCheck, Zap, Globe } from "lucide-react";

export default function LandingPage() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary rounded-lg text-primary-foreground">
            <Truck className="w-6 h-6" />
          </div>
          <span className="text-xl font-bold font-display">FreightFlow</span>
        </div>
        <Button onClick={handleLogin} size="lg" className="font-semibold shadow-lg shadow-primary/20">
          Login / Sign Up
        </Button>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-20 lg:py-32 flex flex-col lg:flex-row items-center gap-12">
        <div className="lg:w-1/2 space-y-8">
          <h1 className="text-5xl lg:text-7xl font-display font-bold leading-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
            Logistics moving at the speed of trust.
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed max-w-lg">
            Connect directly with reliable drivers and shippers. Transparent pricing, real-time tracking, and instant booking.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button onClick={handleLogin} size="xl" className="text-lg h-14 px-8 rounded-xl shadow-xl shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-1 transition-all">
              Get Started Now
            </Button>
            <Button variant="outline" size="xl" className="text-lg h-14 px-8 rounded-xl border-2">
              How it Works
            </Button>
          </div>
        </div>
        
        <div className="lg:w-1/2 relative">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/30 to-purple-500/30 blur-[100px] rounded-full opacity-50" />
          {/* Unsplash abstract logistics image */}
          {/* Abstract geometric shapes or stylized truck concept */}
          <div className="relative z-10 rounded-2xl overflow-hidden shadow-2xl border border-white/20 glass-panel p-2">
            <img 
              src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=2070&auto=format&fit=crop" 
              alt="Logistics Dashboard Concept" 
              className="rounded-xl w-full h-auto object-cover"
            />
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="bg-muted/50 py-24">
        <div className="container mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold font-display mb-4">Why choose FreightFlow?</h2>
            <p className="text-muted-foreground text-lg">We've simplified the entire logistics process so you can focus on moving your business forward.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<ShieldCheck className="w-8 h-8 text-primary" />}
              title="Verified Partners"
              description="Every driver and shipper is vetted to ensure cargo safety and payment security."
            />
            <FeatureCard 
              icon={<Zap className="w-8 h-8 text-primary" />}
              title="Instant Booking"
              description="No more phone calls. Book loads instantly with transparent upfront pricing."
            />
            <FeatureCard 
              icon={<Globe className="w-8 h-8 text-primary" />}
              title="Real-time Tracking"
              description="Know exactly where your cargo is with GPS tracking on every active load."
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="bg-background p-8 rounded-2xl shadow-sm border hover:shadow-md transition-all">
      <div className="mb-4 bg-primary/10 w-fit p-3 rounded-xl">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-2">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
