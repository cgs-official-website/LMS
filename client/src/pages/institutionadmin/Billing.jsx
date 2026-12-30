import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import "../../styles/institution-theme.css";
import "../../styles/institution-billing.css";

import {
  Wallet,
  CreditCard,
  Clock,
  CheckCircle2,
  Receipt,
  Search,
  Download,
  RefreshCw,
  GraduationCap,
  CalendarDays,
  AlertCircle,
  FileText,
  XCircle,
  IndianRupee,
} from "lucide-react";

const currency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusClass = (status) => {
  switch (status) {
    case "PAID":
      return "paid";

    case "REJECTED":
      return "rejected";

    default:
      return "pending";
  }
};

export default function Billing() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [availablePlans, setAvailablePlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [payMethod, setPayMethod] = useState("CARD");
  const [upgrading, setUpgrading] = useState(false);
  const [upgradeMsg, setUpgradeMsg] = useState("");
  const [upgradeErr, setUpgradeErr] = useState("");

  const loadBilling = async () => {
    try {
      setLoading(true);
      setError("");

      const [response, plansRes] = await Promise.all([
        api.get("/institution/billing/summary"),
        api.get("/institution/subscription/plans").catch(() => ({ data: { plans: [] } })),
      ]);

      setData(response.data);
      const list = Array.isArray(plansRes.data?.plans) ? plansRes.data.plans : [];
      setAvailablePlans(list);
      if (response.data?.subscription?.planId) {
        setSelectedPlanId(response.data.subscription.planId);
      } else if (list.length) {
        setSelectedPlanId(list[0].id);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load billing information."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRenewOrUpgrade = async (e) => {
    e.preventDefault();
    if (!selectedPlanId) return;
    setUpgradeErr("");
    setUpgradeMsg("");
    setUpgrading(true);
    try {
      const checkoutRes = await api.post("/institution/subscription/checkout", {
        planId: selectedPlanId,
        method: payMethod,
      });
      const order = checkoutRes.data?.data;
      const confirmRes = await api.post("/institution/subscription/confirm", {
        orderId: order.orderId,
        transactionCode: order.transactionCode,
        paymentSignature: order.paymentSignature,
        gatewayPaymentId: order.gatewayRef,
        method: payMethod,
        outcome: "SUCCESSFUL",
      });
      setUpgradeMsg(confirmRes.data?.message || "Subscription renewed/upgraded successfully.");
      window.dispatchEvent(new Event("subscription:updated"));
      await loadBilling();
    } catch (err) {
      setUpgradeErr(err.response?.data?.message || "Failed to process subscription payment.");
    } finally {
      setUpgrading(false);
    }
  };

  useEffect(() => {
    loadBilling();
  }, []);

  const transactions = data?.transactions || [];

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const matchesSearch =
        item.description
          ?.toLowerCase()
          .includes(search.toLowerCase()) ||
        item.transactionId
          ?.toLowerCase()
          .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" ||
        item.status === statusFilter;

      const matchesType =
        typeFilter === "ALL" ||
        item.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [transactions, search, statusFilter, typeFilter]);

  const handlePrintReceipt = (transaction) => {
    if (transaction.status !== "PAID") {
      alert("Receipt is available only for completed payments.");
      return;
    }

    const receiptWindow = window.open(
      "",
      "_blank",
      "width=800,height=700"
    );

    if (!receiptWindow) {
      alert("Please allow pop-ups to print the receipt.");
      return;
    }

    receiptWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payment Receipt</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 40px;
            color: #2E1065;
          }

          .receipt {
            max-width: 650px;
            margin: auto;
            border: 1px solid #ddd;
            padding: 35px;
            border-radius: 12px;
          }

          h1 {
            color: #4C1D95;
            margin-bottom: 5px;
          }

          .subtitle {
            color: #777;
            margin-bottom: 30px;
          }

          .row {
            display: flex;
            justify-content: space-between;
            padding: 13px 0;
            border-bottom: 1px solid #eee;
          }

          .total {
            font-size: 23px;
            font-weight: bold;
            color: #4C1D95;
            margin-top: 25px;
          }

          .paid {
            color: #16834c;
            font-weight: bold;
          }

          @media print {
            button {
              display: none;
            }
          }
        </style>
      </head>

      <body>
        <div class="receipt">
          <h1>Payment Receipt</h1>
          <p class="subtitle">Unified LMS</p>

          <div class="row">
            <span>Transaction ID</span>
            <strong>${transaction.transactionId}</strong>
          </div>

          <div class="row">
            <span>Payment Type</span>
            <strong>Public Course Purchase</strong>
          </div>

          <div class="row">
            <span>Courses</span>
            <strong>${transaction.description}</strong>
          </div>

          <div class="row">
            <span>Seats</span>
            <strong>${transaction.seats}</strong>
          </div>

          <div class="row">
            <span>Payment Date</span>
            <strong>${formatDate(transaction.paidAt)}</strong>
          </div>

          <div class="row">
            <span>Payment Status</span>
            <strong class="paid">PAID</strong>
          </div>

          <div class="total">
            Amount Paid: ${currency(transaction.amount)}
          </div>

          <p style="margin-top:40px;color:#777;font-size:12px">
            This receipt is generated from the Unified LMS billing
            records. It is not a tax invoice.
          </p>

          <button onclick="window.print()">Print Receipt</button>
        </div>
      </body>
      </html>
    `);

    receiptWindow.document.close();
  };

  if (loading) {
    return (
      <div className="billing-loading">
        <RefreshCw className="billing-spin" size={24} />
        <p>Loading billing information...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="billing-error">
        <AlertCircle size={25} />
        <p>{error}</p>

        <button onClick={loadBilling}>
          Try Again
        </button>
      </div>
    );
  }

  const overview = data?.overview || {};

  return (
    <div className="ia billing-page">

      {/* PAGE HEADER */}

      <div className="billing-header">
        <div>
          <span className="billing-eyebrow">
            FINANCIAL MANAGEMENT
          </span>

          <h1>Billing & Payments</h1>

          <p>
            Manage your institution subscription and public
            course purchases in one place.
          </p>
        </div>

        <button
          className="billing-refresh"
          onClick={loadBilling}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* OVERVIEW CARDS */}

      <div className="billing-stats">

        <div className="billing-stat-card">
          <div className="billing-stat-icon purple">
            <Wallet size={23} />
          </div>

          <div>
            <span>Total Paid</span>
            <h2>{currency(overview.totalPaid)}</h2>
            <small>Completed course payments</small>
          </div>
        </div>

        <div className="billing-stat-card">
          <div className="billing-stat-icon orange">
            <Clock size={23} />
          </div>

          <div>
            <span>Pending Amount</span>
            <h2>{currency(overview.pendingAmount)}</h2>
            <small>Awaiting payment confirmation</small>
          </div>
        </div>

        <div className="billing-stat-card">
          <div className="billing-stat-icon green">
            <CheckCircle2 size={23} />
          </div>

          <div>
            <span>Completed Payments</span>
            <h2>{overview.paidCount || 0}</h2>
            <small>Successful transactions</small>
          </div>
        </div>

        <div className="billing-stat-card">
          <div className="billing-stat-icon pink">
            <Receipt size={23} />
          </div>

          <div>
            <span>Total Transactions</span>
            <h2>{overview.totalTransactions || 0}</h2>
            <small>All course purchase requests</small>
          </div>
        </div>

      </div>

      {/* SUBSCRIPTION SECTION */}

      <section className="billing-section">

        <div className="billing-section-heading">
          <div>
            <h2>Institution Subscription</h2>
            <p>
              View your institution's LMS subscription details.
            </p>
          </div>

          <span className="billing-coming-badge">
            {data?.subscription
              ? data.subscription.hasActiveSubscription
                ? "Active Plan"
                : data.subscription.status || "Pending Payment"
              : "Subscription Management"}
          </span>
        </div>

        <div className="billing-subscription-card">

          <div className="billing-subscription-icon">
            <GraduationCap size={30} />
          </div>

          {data?.subscription ? (
            <>
              <div className="billing-subscription-content">
                <h3>{data.subscription.planName}</h3>

                <p>
                  {data.subscription.hasActiveSubscription
                    ? `${data.subscription.enabledModules?.length || 0} subscribed modules active. Limit: ${data.subscription.limits?.students ?? 0} students, ${data.subscription.limits?.teachers ?? 0} teachers, ${data.subscription.limits?.storageGb ?? 0} GB storage.`
                    : `Subscription is ${data.subscription.status}. Paid modules are locked until payment is confirmed.`}
                </p>

                <div className="billing-subscription-details">
                  <span>
                    <CreditCard size={15} />
                    Plan: {currency(data.subscription.price)} / {data.subscription.billingDuration}
                  </span>

                  <span>
                    <CalendarDays size={15} />
                    Activated: {formatDate(data.subscription.startDate)} · Expiry: {formatDate(data.subscription.expiryDate)} ({data.subscription.daysRemaining ?? 0} days left)
                  </span>
                </div>

                <div style={{ fontSize: 12.5, color: "#334155", marginTop: 8 }}>
                  Usage: <strong>{data.subscription.usage?.students ?? 0}/{data.subscription.limits?.students ?? 0}</strong> Students ·{" "}
                  <strong>{data.subscription.usage?.teachers ?? 0}/{data.subscription.limits?.teachers ?? 0}</strong> Teachers ·{" "}
                  <strong>{data.subscription.usage?.courses ?? 0}/{data.subscription.limits?.courses ?? 0}</strong> Courses ·{" "}
                  <strong>{data.subscription.usage?.storageGb ?? 0}/{data.subscription.limits?.storageGb ?? 0} GB</strong> Storage
                </div>

                {(data.subscription.enabledModules?.length > 0 || data.subscription.configuredModules?.length > 0) && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                    {(data.subscription.hasActiveSubscription
                      ? data.subscription.enabledModules
                      : data.subscription.configuredModules
                    ).map((mod) => (
                      <span
                        key={mod}
                        style={{
                          fontSize: 11,
                          padding: "3px 8px",
                          borderRadius: 6,
                          background: data.subscription.hasActiveSubscription ? "#ede9fe" : "#f1f5f9",
                          color: data.subscription.hasActiveSubscription ? "#5b21b6" : "#64748b",
                        }}
                      >
                        {mod}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="billing-subscription-status">
                <span>
                  {data.subscription.hasActiveSubscription
                    ? "ACTIVE"
                    : data.subscription.status}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="billing-subscription-content">
                <h3>No Active Subscription Plan</h3>

                <p>
                  No subscription plan is assigned to this institution yet.
                </p>

                <div className="billing-subscription-details">
                  <span>
                    <CreditCard size={15} />
                    Plan: Not configured
                  </span>

                  <span>
                    <CalendarDays size={15} />
                    Renewal: Not available
                  </span>
                </div>
              </div>

              <div className="billing-subscription-status">
                <span>NOT CONFIGURED</span>
              </div>
            </>
          )}

        </div>

        {availablePlans.length > 0 && (
          <form
            onSubmit={handleRenewOrUpgrade}
            style={{
              marginTop: 16,
              padding: 16,
              borderRadius: 12,
              background: "#f8f7fc",
              border: "1px solid #ede9fe",
            }}
          >
            <h4 style={{ margin: "0 0 8px", color: "#2e1065" }}>Renew or Upgrade Subscription Plan</h4>
            {upgradeMsg && (
              <div style={{ color: "#15803d", fontWeight: 600, marginBottom: 8 }}>{upgradeMsg}</div>
            )}
            {upgradeErr && (
              <div style={{ color: "#b91c1c", fontWeight: 600, marginBottom: 8 }}>{upgradeErr}</div>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <select
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", minWidth: 260 }}
              >
                {availablePlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {currency(p.price)} / {p.durationDays}d ({p.studentLimit} stu, {p.teacherLimit} tch, {p.courseLimit} crs, {p.storageLimitGb} GB)
                  </option>
                ))}
              </select>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
              >
                <option value="CARD">Card</option>
                <option value="UPI">UPI</option>
                <option value="NETBANKING">NetBanking</option>
              </select>
              <button type="submit" className="billing-refresh" disabled={upgrading}>
                {upgrading ? "Processing..." : "Pay & Activate Plan"}
              </button>
            </div>
          </form>
        )}

      </section>

      {/* TRANSACTION HISTORY */}

      <section className="billing-section">

        <div className="billing-section-heading">
          <div>
            <h2>Transaction History</h2>
            <p>
              Track payments made for public learning platform courses.
            </p>
          </div>

          <div className="billing-transaction-count">
            {filteredTransactions.length} Transactions
          </div>
        </div>

        {/* FILTERS */}

        <div className="billing-filters">

          <div className="billing-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search transaction or course..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">All Types</option>
            <option value="PUBLIC_COURSE">
              Public Course
            </option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
          </select>

        </div>

        {/* TRANSACTION TABLE */}

        <div className="billing-table-wrapper">

          <table className="billing-table">

            <thead>
              <tr>
                <th>Transaction</th>
                <th>Purchase Details</th>
                <th>Date</th>
                <th>Seats</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Receipt</th>
              </tr>
            </thead>

            <tbody>

              {filteredTransactions.map((item) => (

                <tr key={item.id}>

                  <td>
                    <div className="billing-transaction-id">
                      <FileText size={17} />

                      <span>{item.transactionId}</span>
                    </div>

                    <small>Public Course</small>
                  </td>

                  <td>
                    <div className="billing-course-name">
                      {item.description}
                    </div>

                    <small>
                      {item.courses?.length || 0} course(s)
                    </small>
                  </td>

                  <td>
                    {formatDate(item.paidAt || item.createdAt)}
                  </td>

                  <td>{item.seats}</td>

                  <td className="billing-amount">
                    {item.amount
                      ? currency(item.amount)
                      : "Awaiting quote"}
                  </td>

                  <td>
                    <span
                      className={`billing-status ${getStatusClass(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td>
                    {item.status === "PAID" ? (
                      <button
                        className="billing-receipt-btn"
                        onClick={() => handlePrintReceipt(item)}
                        title="Print receipt"
                      >
                        <Download size={16} />
                        Receipt
                      </button>
                    ) : (
                      <span className="billing-no-receipt">
                        Not available
                      </span>
                    )}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

          {filteredTransactions.length === 0 && (

            <div className="billing-empty">
              <Receipt size={35} />

              <h3>No transactions found</h3>

              <p>
                Your payment history will appear here when
                you request or purchase public courses.
              </p>

            </div>

          )}

        </div>

        {availablePlans.length > 0 && (
          <form
            onSubmit={handleRenewOrUpgrade}
            style={{
              marginTop: 16,
              padding: 16,
              borderRadius: 12,
              background: "#f8f7fc",
              border: "1px solid #ede9fe",
            }}
          >
            <h4 style={{ margin: "0 0 8px", color: "#2e1065" }}>Renew or Upgrade Subscription Plan</h4>
            {upgradeMsg && (
              <div style={{ color: "#15803d", fontWeight: 600, marginBottom: 8 }}>{upgradeMsg}</div>
            )}
            {upgradeErr && (
              <div style={{ color: "#b91c1c", fontWeight: 600, marginBottom: 8 }}>{upgradeErr}</div>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <select
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", minWidth: 260 }}
              >
                {availablePlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {currency(p.price)} / {p.durationDays}d ({p.studentLimit} stu, {p.teacherLimit} tch, {p.courseLimit} crs, {p.storageLimitGb} GB)
                  </option>
                ))}
              </select>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
              >
                <option value="CARD">Card</option>
                <option value="UPI">UPI</option>
                <option value="NETBANKING">NetBanking</option>
              </select>
              <button type="submit" className="billing-refresh" disabled={upgrading}>
                {upgrading ? "Processing..." : "Pay & Activate Plan"}
              </button>
            </div>
          </form>
        )}

      </section>

      {/* BILLING INFORMATION */}

      <section className="billing-information">

        <div className="billing-info-icon">
          <IndianRupee size={23} />
        </div>

        <div>
          <h3>Need help with a payment?</h3>

          <p>
            If you have a question about a course purchase,
            payment status or receipt, contact your LMS
            Super Admin.
          </p>
        </div>

        {availablePlans.length > 0 && (
          <form
            onSubmit={handleRenewOrUpgrade}
            style={{
              marginTop: 16,
              padding: 16,
              borderRadius: 12,
              background: "#f8f7fc",
              border: "1px solid #ede9fe",
            }}
          >
            <h4 style={{ margin: "0 0 8px", color: "#2e1065" }}>Renew or Upgrade Subscription Plan</h4>
            {upgradeMsg && (
              <div style={{ color: "#15803d", fontWeight: 600, marginBottom: 8 }}>{upgradeMsg}</div>
            )}
            {upgradeErr && (
              <div style={{ color: "#b91c1c", fontWeight: 600, marginBottom: 8 }}>{upgradeErr}</div>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <select
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", minWidth: 260 }}
              >
                {availablePlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {currency(p.price)} / {p.durationDays}d ({p.studentLimit} stu, {p.teacherLimit} tch, {p.courseLimit} crs, {p.storageLimitGb} GB)
                  </option>
                ))}
              </select>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
              >
                <option value="CARD">Card</option>
                <option value="UPI">UPI</option>
                <option value="NETBANKING">NetBanking</option>
              </select>
              <button type="submit" className="billing-refresh" disabled={upgrading}>
                {upgrading ? "Processing..." : "Pay & Activate Plan"}
              </button>
            </div>
          </form>
        )}

      </section>

    </div>
  );
}