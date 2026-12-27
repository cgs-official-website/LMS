import React, { useCallback, useEffect, useState } from "react";
import { CreditCard, Receipt } from "lucide-react";

import { learnerApi } from "../../services/learnerApi";
import {
  EmptyState,
  ErrorState,
  formatDate,
  formatMoney,
  LoadingState,
  StatCard,
} from "../../components/dashboard/DashboardShared";

function LearnerPayments() {
  const [data, setData] = useState({ summary: { totalSpent: 0, count: 0 }, transactions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await learnerApi.listPayments());
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load payment history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  if (loading) return <LoadingState label="Loading payment receipts..." />;
  if (error) return <ErrorState message={error} onRetry={loadPayments} />;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Payment History</h1>
          <p>Receipts and transaction details for your paid course enrollments.</p>
        </div>
      </div>

      <section className="dash-stats-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
        <StatCard
          icon={CreditCard}
          label="Total Spent"
          value={formatMoney(data.summary.totalSpent)}
          subtext="Across all paid courses"
          tone="navy"
        />
        <StatCard
          icon={Receipt}
          label="Completed Orders"
          value={data.summary.count}
          subtext="Verified course transactions"
          tone="emerald"
        />
      </section>

      <div className="dash-card" style={{ padding: 0, overflow: "hidden" }}>
        {data.transactions.length === 0 ? (
          <div style={{ padding: 28 }}>
            <EmptyState
              icon={Receipt}
              title="No paid transactions yet"
              description="Free courses do not require payment. Paid course purchases will appear here with receipt references."
            />
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Course</th>
                  <th>Instructor</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong style={{ color: "#52366F", fontSize: 12 }}>{t.referenceCode}</strong>
                    </td>
                    <td>
                      <strong style={{ color: "#1D356D" }}>{t.courseTitle}</strong>
                      <div style={{ fontSize: 11, color: "#7D889D" }}>{t.category}</div>
                    </td>
                    <td>{t.instructorName}</td>
                    <td>{t.paymentMethod.replace("_", " ")}</td>
                    <td>
                      <span className="dash-badge badge-success">{t.status}</span>
                    </td>
                    <td>{formatDate(t.createdAt)}</td>
                    <td style={{ textAlign: "right", fontWeight: 800, color: "#1D356D" }}>
                      {formatMoney(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default LearnerPayments;
