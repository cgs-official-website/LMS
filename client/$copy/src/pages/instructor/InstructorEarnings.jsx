import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, DollarSign, ShoppingBag, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { instructorApi } from "../../services/instructorApi";
import {
  EmptyState,
  ErrorState,
  formatCurrency,
  formatDate,
  formatMoney,
  LoadingState,
  StatCard,
  StatusBadge,
} from "../../components/dashboard/DashboardShared";

function InstructorEarnings() {
  const [data, setData] = useState(null);
  const [txData, setTxData] = useState({ commissionRatePercent: 15, summary: { grossTotal: 0, platformFeeTotal: 0, netPayoutTotal: 0, count: 0 }, transactions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEarnings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [result, txResult] = await Promise.all([
        instructorApi.getEarnings(),
        instructorApi.getTransactions().catch(() => ({
          commissionRatePercent: 15,
          summary: { grossTotal: 0, platformFeeTotal: 0, netPayoutTotal: 0, count: 0 },
          transactions: [],
        })),
      ]);
      setData(result);
      setTxData(txResult);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load earnings data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEarnings();
  }, [loadEarnings]);

  if (loading) return <LoadingState label="Calculating your earnings..." />;
  if (error) return <ErrorState message={error} onRetry={loadEarnings} />;

  const { summary, monthlyTrend, courseBreakdown } = data;

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Earnings & Revenue</h1>
          <p>Track gross revenue performance across your free and paid courses.</p>
        </div>
      </div>

      <section className="dash-stats-grid">
        <StatCard
          icon={DollarSign}
          label="Gross Revenue"
          value={formatMoney(summary.totalRevenue)}
          subtext="Cumulative course sales"
          tone="emerald"
        />
        <StatCard
          icon={ShoppingBag}
          label="Paid Enrollments"
          value={summary.totalPaidEnrollments}
          subtext="Across monetized courses"
          tone="navy"
        />
        <StatCard
          icon={TrendingUp}
          label="Average Order Value"
          value={formatMoney(summary.avgOrderValue)}
          subtext="Per paid enrollment"
          tone="pink"
        />
        <StatCard
          icon={BookOpen}
          label="Paid Courses"
          value={summary.paidCourses}
          subtext="Active priced listings"
          tone="plum"
        />
      </section>

      <div className="dash-card" style={{ marginBottom: 24 }}>
        <div className="dash-card-header">
          <div>
            <h3>Monthly Revenue Overview</h3>
            <p>Trailing 6 months of gross earnings</p>
          </div>
        </div>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <AreaChart data={monthlyTrend} margin={{ top: 12, right: 16, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="earnArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#269B72" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#269B72" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F7" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#748096", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#748096", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val) => formatMoney(val)}
                contentStyle={{ borderRadius: 12, border: "1px solid #E6EAF2" }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#269B72"
                strokeWidth={2.5}
                fill="url(#earnArea)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="dash-card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="dash-card-header" style={{ padding: "20px 24px 0" }}>
          <div>
            <h3>Revenue by Course</h3>
            <p>Breakdown of enrollments and earnings share</p>
          </div>
        </div>

        {courseBreakdown.length === 0 ? (
          <div style={{ padding: 24 }}>
            <EmptyState
              icon={DollarSign}
              title="No course revenue yet"
              description="Once learners enroll in your courses, earnings details will appear here."
            />
          </div>
        ) : (
          <div className="dash-table-wrap" style={{ marginTop: 14 }}>
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Status</th>
                  <th>Price</th>
                  <th>Enrollments</th>
                  <th>Share</th>
                  <th style={{ textAlign: "right" }}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {courseBreakdown.map((c) => {
                  const share = summary.totalRevenue
                    ? Math.round((c.revenue / summary.totalRevenue) * 100)
                    : 0;
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong style={{ color: "#1D356D" }}>{c.title}</strong>
                        <div style={{ fontSize: 11, color: "#7D889D" }}>{c.category}</div>
                      </td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td>{formatCurrency(c.price)}</td>
                      <td>{c.enrollmentCount}</td>
                      <td style={{ minWidth: 140 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div className="dash-progress-track">
                            <div className="dash-progress-fill complete" style={{ width: `${share}%` }} />
                          </div>
                          <small style={{ fontWeight: 700, color: "#21865D" }}>{share}%</small>
                        </div>
                      </td>
                      <td style={{ textAlign: "right", fontWeight: 800, color: "#1D356D" }}>
                        {formatMoney(c.revenue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="dash-card" style={{ padding: 0, overflow: "hidden", marginTop: 24 }}>
        <div className="dash-card-header" style={{ padding: "20px 24px 0" }}>
          <div>
            <h3>Transactions & Net Payouts</h3>
            <p>
              Platform fee: {txData.commissionRatePercent}% · Net instructor payout:{" "}
              <strong style={{ color: "#21865D" }}>{formatMoney(txData.summary.netPayoutTotal)}</strong>{" "}
              (Gross {formatMoney(txData.summary.grossTotal)} − Fee {formatMoney(txData.summary.platformFeeTotal)})
            </p>
          </div>
        </div>
        {txData.transactions.length === 0 ? (
          <div style={{ padding: 24 }}>
            <p style={{ color: "#748096", fontSize: 13, margin: 0 }}>
              No completed paid course transactions yet.
            </p>
          </div>
        ) : (
          <div className="dash-table-wrap" style={{ marginTop: 14 }}>
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Learner</th>
                  <th>Course</th>
                  <th>Amount</th>
                  <th>Platform Fee</th>
                  <th>Net Payout</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {txData.transactions.map((t) => (
                  <tr key={t.id}>
                    <td><strong style={{ color: "#52366F", fontSize: 12 }}>{t.referenceCode}</strong></td>
                    <td>{t.learnerName}</td>
                    <td>{t.courseTitle}</td>
                    <td>{formatMoney(t.amount)}</td>
                    <td style={{ color: "#C34242" }}>−{formatMoney(t.platformFee)}</td>
                    <td style={{ fontWeight: 800, color: "#21865D" }}>{formatMoney(t.instructorEarning)}</td>
                    <td>{formatDate(t.createdAt)}</td>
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

export default InstructorEarnings;
