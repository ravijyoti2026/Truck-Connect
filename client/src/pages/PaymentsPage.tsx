import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, DollarSign, TrendingUp, Wallet, CreditCard } from "lucide-react";
import { format } from "date-fns";
import type { Transaction } from "@shared/schema";

export default function PaymentsPage() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  
  const { data: transactions, isLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isDriver = profile?.role === "driver";
  const totalAmount = transactions?.reduce((sum, t) => sum + parseFloat(t.amount), 0) || 0;
  const totalCommission = transactions?.reduce((sum, t) => sum + parseFloat(t.commission), 0) || 0;
  const totalNet = transactions?.reduce((sum, t) => sum + parseFloat(t.netAmount), 0) || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {isDriver ? "Earnings" : "Payments"}
        </h1>
        <p className="text-muted-foreground mt-1">
          {isDriver 
            ? "Track your earnings and payouts from completed deliveries." 
            : "View your payment history and transaction details."
          }
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {isDriver ? "Total Earned" : "Total Paid"}
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalAmount.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Across {transactions?.length || 0} transactions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Platform Fee (15%)</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">${totalCommission.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Commission on all transactions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {isDriver ? "Net Earnings" : "Net Amount"}
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">${totalNet.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              After platform fees
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>
            All your {isDriver ? "earnings" : "payments"} in one place.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!transactions || transactions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No transactions yet</p>
              <p className="text-sm">Transactions will appear here after loads are completed and paid.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.map((transaction) => (
                <div 
                  key={transaction.id} 
                  className="flex items-center justify-between p-4 border rounded-lg"
                  data-testid={`transaction-${transaction.id}`}
                >
                  <div className="space-y-1">
                    <p className="font-medium">Load #{transaction.loadId}</p>
                    <p className="text-sm text-muted-foreground">
                      {transaction.createdAt && format(new Date(transaction.createdAt), "MMM d, yyyy 'at' h:mm a")}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold">${parseFloat(transaction.amount).toFixed(2)}</span>
                      <Badge variant={transaction.status === "completed" ? "default" : "secondary"}>
                        {transaction.status}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <span className="text-orange-600">-${parseFloat(transaction.commission).toFixed(2)} fee</span>
                      {" → "}
                      <span className="text-green-600">${parseFloat(transaction.netAmount).toFixed(2)} net</span>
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
