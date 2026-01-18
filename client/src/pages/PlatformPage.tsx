import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, DollarSign, TrendingUp, Activity, BarChart3 } from "lucide-react";
import { format } from "date-fns";

export default function PlatformPage() {
  const { data, isLoading } = useQuery({
    queryKey: [api.platform.stats.path],
    queryFn: async () => {
      const res = await fetch(api.platform.stats.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch platform stats");
      return res.json() as Promise<{
        totalTransactions: number;
        totalVolume: number;
        totalCommission: number;
        transactions: Array<{
          id: number;
          loadId: number;
          amount: string;
          commission: string;
          netAmount: string;
          status: string;
          createdAt: string;
        }>;
      }>;
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const stats = data || { totalTransactions: 0, totalVolume: 0, totalCommission: 0, transactions: [] };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-page-title">Platform Earnings</h1>
        <p className="text-muted-foreground">
          Your commission from hosting FreightFlow (15% of all transactions)
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Commission</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600" data-testid="text-total-commission">
              ${stats.totalCommission.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Your platform earnings
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Volume</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-volume">
              ${stats.totalVolume.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total transaction value
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transactions</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-transaction-count">
              {stats.totalTransactions}
            </div>
            <p className="text-xs text-muted-foreground">
              Completed payments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Commission Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">15%</div>
            <p className="text-xs text-muted-foreground">
              Per transaction
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>
            All platform transactions and your commission from each
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats.transactions.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No transactions yet. Commission will appear here when loads are delivered and paid.
            </p>
          ) : (
            <div className="space-y-4">
              {stats.transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                  data-testid={`row-transaction-${transaction.id}`}
                >
                  <div className="space-y-1">
                    <p className="font-medium">Load #{transaction.loadId}</p>
                    <p className="text-sm text-muted-foreground">
                      {transaction.createdAt ? format(new Date(transaction.createdAt), "MMM d, yyyy 'at' h:mm a") : "N/A"}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="font-medium">${parseFloat(transaction.amount).toFixed(2)} total</p>
                    <div className="flex items-center gap-2 justify-end">
                      <Badge variant="secondary" className="text-green-600">
                        +${parseFloat(transaction.commission).toFixed(2)} commission
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
