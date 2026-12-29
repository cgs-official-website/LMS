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

  const loadBilling = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        "/institution/billing/summary"
      );

      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load billing information."
      );
    } finally {
      setLoading(false);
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
            Subscription Management
          </span>
        </div>

        <div className="billing-subscription-card">

          <div className="billing-subscription-icon">
            <GraduationCap size={30} />
          </div>

          <div className="billing-subscription-content">
            <h3>No Active Subscription Plan</h3>

            <p>
              Your institution subscription plan is not yet
              connected to the billing system.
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

        </div>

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

      </section>

    </div>
  );
}