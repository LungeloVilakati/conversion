const express = require("express");
const axios = require("axios");
const dotenv = require("dotenv");
const path = require("path");
const nodemailer = require("nodemailer");
const puppeteer = require("puppeteer");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors()); // Enable CORS for all routes
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Load .env file from the project root, one level up from the current directory
dotenv.config(); // Load .env file from the current directory
app.use(express.static(path.join(__dirname, 'src')));

const PORT = process.env.PORT || 3000;

// Helper to call network auth, signup and signin endpoints
const api = axios.create({
  baseURL: process.env.API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "*/*",
    Authorization: process.env.API_KEY,
  },
});

// store active SSE clients keyed by txId for TOPUP Payments
const sseClients = new Map();

// Network auth
app.post("/network/authentication", async (req, res) => {
  try {
    const response = await api.post("/network/express/authenticate", {
      version: "1.0.0",
      network: {
        id: process.env.API_NETWORK_ID,
      },
      data: {
        key: process.env.API_KEY,
      },
    });

    res.json(response.data);
  } catch (err) {
    handleException(err, res, "authentication");
  }
});

//USER ENDPOINTS
// Create user
app.post("/user/signup", async (req, res) => {
  try {
    const { firstName, lastName, email, password, mobileNumber } = req.body;

    const response = await api.post("/network/express/consumer", {
      version: "1.0.0",
      network: {
        id: process.env.API_NETWORK_ID,
      },
      data: {
        msisdn: mobileNumber,
        name: {
          first: firstName,
          last: lastName,
          second: `${firstName} ${lastName}`,
        },
        send_notification: false,
        email: email,
        password: password,
        password_reset_required: false,
        abstract: {},
      },
    });

    res.json(response.data);
  } catch (err) {
    handleException(err, res, "user signup");
  }
});

// Login user
app.post("/user/login", async (req, res) => {
  try {
    const { identifier, password } = req.body;

    var payload = null;

    if (identifier.includes("@")) {
      payload = {
        password: password,
        email: identifier,
      };
    } else {
      payload = {
        password: password,
        msisdn: identifier,
      };
    }

    const response = await api.post("/network/express/authenticate/sso", {
      version: "1.0.0",
      network: {
        id: process.env.API_NETWORK_ID,
      },
      data: payload,
    });

    res.json(response.data);
  } catch (err) {
    handleException(err, res, "user signin");
  }
});

// User session
app.get("/user/session", async (req, res) => {
  try {
    const bearerToken = req.headers["authorization"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.get("/network/express/authenticate/session");

    res.json(response.data);
  } catch (err) {
    handleException(err, res, "user session");
  }
});

// User info by mobile number
app.get("/user/info/mobile-number", async (req, res) => {
  try {
    const bearerToken = req.headers["authorization"];
    const msisdn = req.headers["msisdn"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.request(
      `/network/express/consumer/${msisdn}`
    );

    res.json(response.data);
  } catch (err) {
    handleException(err, res, "user details by mobile number");
  }
});

// Create wallet
app.post("/wallet/create", async (req, res) => {
  try {
    const { payload } = req.body;
    const bearerToken = req.headers["authorization"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.post("/network/express/wallet", {
      version: "1.0.0",
      data: {
        msisdn: payload.mobile,
        currency: "ZAR",
        alias: `${payload.mobile} account`,
        send_notification: false,
        abstract: payload,
      },
    });
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "wallet creation");
  }
});

// Check wallet
app.get("/wallet/check", async (req, res) => {
  try {
    const bearerToken = req.headers["authorization"];
    const msisdn = req.headers["msisdn"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.get(
      `/network/express/wallet/${msisdn}?currency=ZAR`
    );
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "get wallet");
  }
});

// Topup wallet
app.post("/wallet/topup", async (req, res) => {
  try {
    const { payload } = req.body;
    const bearerToken = req.headers["authorization"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        "Content-Type": "application/json",
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    //Test card details for card topups:
    // Card Number	4242424242424242

    const response = await request.post("/network/express/wallet/topup", {
      version: "1.0.0",
      data: {
        msisdn: payload.msisdn,
        currency: "ZAR",
        amount: Number(payload.amount),
        tender_type: payload.type,
        unlock: true,
        redirect: true,
        redirect_url: `${process.env.NOTIFY_URL}/webhook/topup/topup-redirect`,
        redirect_display: true,
        send_notification: true,
        abstract: payload,
      },
    });
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "topup wallet");
  }
});

// Wallet Transactions
app.get("/wallet/transactions", async (req, res) => {
  try {
    const bearerToken = req.headers["authorization"];
    const msisdn = req.headers["msisdn"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.get(
      `/network/express/wallet/${msisdn}/transaction?currency=ZAR&show_all=true&limit=1000&offset=0`
    );
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "wallet transactions");
  }
});

// Wallet Cashout
app.post("/wallet/cashout", async (req, res) => {
  try {
    const { payload } = req.body;
    const bearerToken = req.headers["authorization"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        "Content-Type": "application/json",
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.post("/network/express/wallet/cashout", {
      version: "1.0.0",
      data: {
        msisdn: payload.msisdn,
        currency: "ZAR",
        amount: Number(payload.amount),
        tender_type: payload.type,
        reference: payload.reference,
        send_notification: true,
        abstract: payload,
      },
    });
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "wallet cashout");
  }
});

// Wallet Payment
app.post("/wallet/pay/eft", async (req, res) => {
  try {
    const { payload } = req.body;
    const bearerToken = req.headers["authorization"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        "Content-Type": "application/json",
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    //TODO: REF NOTES
    // Fill in the wallet owners msisdn, payment amount, currency code, reference (source and destination)
    // and select the service type, standard or realtime.
    // There will be an expected processing time and cost associated to each so be sure to confirm these with your account owner.
    // You will need to supply the recipient snsi You can do this by retrieving all recipients (bank beneficiary) associated to an entity by
    // following step (Retrieving Recipients against and entity) You will also require the MFA code if thats enabled on the network.
    // If the user hasn't registered their device for MFA you will need to send the OTP via SMS
    // which can be done as per the step (Sending an OTP SMS) the 6 digit code needs to be send in the otp field.

    const response = await request.post("/network/express/wallet/payment", {
      version: "1.0.0",
      data: {
        msisdn: payload.msisdn,
        currency: "ZAR",
        amount: Number(payload.amount),
        service_type: payload.serviceType,
        recipient: {
          snsi: payload.recipient.snsi,
        },
        reference: {
          source: payload.referenceSource,
          destination: payload.referenceDestination,
        },
        notification: {
          msisdn: payload.notificationMsisdn,
        },
        send_notification: true,
        abstract: {},
      }
    });
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "wallet payment");
  }
});

//RECIPIENT ENDPOINTS
// Add recipient
app.post("/recipient/add", async (req, res) => {
  try {
    const { payload } = req.body;
    const bearerToken = req.headers["authorization"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        "Content-Type": "application/json",
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.post("/network/express/recipient", {
      version: "1.0.0",
      data: {
        entity: {
          snsi: payload.snsi,
        },
        class: "entity",
        type: "bank_account",
        bank_account: {
          class: payload.bankClass,
          account_type: payload.accountType,
          account_name: payload.accountName,
          account_number: payload.accountNumber,
          branch_code: payload.branchCode,
          country: payload.country,
        },
        reference: {
          source: payload.ownRef,
          destination: payload.targetRef,
        },
        name: payload.recipientName,
        notification: {
          msisdn: payload.notificationNumber,
        },
        abstract: {},
      },
    });

    res.json(response.data);
  } catch (err) {
    handleException(err, res, "add recipient");
  }
});

// Get Recipients
app.get("/recipients", async (req, res) => {
  try {
    const bearerToken = req.headers["authorization"];
    const snsi = req.headers["snsi"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.get(
      `/network/express/recipient?entity=${snsi}&type=bank_account&limit=1000&offset=0`
    );
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "get recipients");
  }
});

// Get Recipient
app.get("/recipient", async (req, res) => {
  try {
    const bearerToken = req.headers["authorization"];
    const snsi = req.headers["snsi"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.get(`network/express/recipient/${snsi}`);
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "get recipient");
  }
});

// Banks
app.get("/banks", async (req, res) => {
  try {
    const bearerToken = req.headers["authorization"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.get("/network/express/bank");
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "get banks");
  }
});

// CHARGE ENDPOINTS
// Charge
app.post("/charge", async (req, res) => {
  try {
    const { payload } = req.body;
    const bearerToken = req.headers["authorization"];

    const request = axios.create({
      baseURL: process.env.API_BASE_URL,
      headers: {
        "Content-Type": "application/json",
        Accept: "*/*",
        Authorization: bearerToken,
      },
    });

    const response = await request.post(
      `/network/express/charge/component/${payload.computation}/summary`,
      {
        version: "1.0.0",
        data: {
          currency: "ZAR",
          amount: Number(payload.amount),
          send_notification: false,
        },
      }
    );
    res.json(response.data);
  } catch (err) {
    handleException(err, res, "charge");
  }
});

function handleException(err, res, endpoint) {
 if (err.response) {
    console.error(`${endpoint} error details:`, {
      status: err.response.status,
      data: err.response.data,
      headers: err.response.headers,
    });
    
    const clientErrorMessage = err.response.data.error || err.response.data.message || `${endpoint} failed`;
    const statusCode = err.response.status;

    res.status(statusCode).json({
      error: clientErrorMessage,
      details: err.response.data
    });

  } else if (err.request) {
    console.error(`${endpoint} request error:`, err.request);
    res.status(500).json({
      error: `No response received from external API for ${endpoint}`,
    });

  } else {
    console.error(`Error setting up ${endpoint} request:`, err.message);
    res.status(500).json({
      error: `An internal server error occurred while processing ${endpoint}`,
    });
  }
}

// ===========================
// PAYSLIP PDF & EMAIL LOGIC
// ===========================

// ------------------------------
// Payslip HTML Template
// ------------------------------
function payslipTemplate(data) {
  const { name, payPeriod, earnings, deductions } = data;

  const totalEarnings = earnings.reduce((sum, e) => sum + e.amount, 0);
  const totalDeductions = deductions.reduce((sum, d) => sum + d.amount, 0);
  const netPay = totalEarnings - totalDeductions;

  return `
  <html>
  <head>
    <style>
      body{font-family:Arial,sans-serif;padding:30px;}
      .header{display:flex;justify-content:space-between;align-items:center;}
      .header img{width:140px;}
      h1{text-align:center;color:#042F2E;}
      table{width:100%;border-collapse:collapse;margin-top:20px;}
      th,td{border:1px solid #E5E7EB;padding:8px;text-align:left;}
      th{background:#f7faf7;color:#042F2E;}
      th:nth-child(2), td:nth-child(2) { text-align: right; } /* Align amounts to the right */
      th:first-child, td:first-child {width: 70%;} /* Fix column alignment */
      .notes { margin-top: 40px; font-size: 13px; color: #444; }
      .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #777; border-top: 1px solid #eee; padding-top: 20px; }
    </style>
  </head>
  <body>
    <div class="header">
      <img src="https://res.cloudinary.com/dgffufsnv/image/upload/v1763578822/youthbank_gfa2ch.png" />
      <div><strong>Youth Bank</strong><br>support@tyba.africa</div>
    </div>
    <h1>Payslip - ${payPeriod}</h1>
    <table>
      <tr><th>Learner's Name</th><td>${name}</td></tr> 
    </table>

    <h2>Earnings</h2>
    <table>
      <tr><th>Description</th><th>Amount (R)</th></tr>
      ${earnings.map(e => `<tr><td>${e.label}</td><td>${e.amount.toFixed(2)}</td></tr>`).join("")}
      <tr><th>Total Earnings</th><th>${totalEarnings.toFixed(2)}</th></tr>
    </table>

    <h2>Deductions</h2>
    <table>
      <tr><th>Description</th><th>Amount (R)</th></tr>
      ${deductions.map(d => `<tr><td>${d.label}</td><td>${d.amount.toFixed(2)}</td></tr>`).join("")}
      <tr><th>Total Deductions</th><th>${totalDeductions.toFixed(2)}</th></tr>
    </table>

    <table style="margin-top: 20px; border: none;">
        <tr>
            <th style="border: none; text-align: left; font-size: 18px;">NET PAY</th>
            <th style="border: none; text-align: right; font-size: 18px;">R ${netPay.toFixed(2)}</th>
        </tr>
    </table>


    <div class="notes">
        &bull; For disputes or queries, email <b>support@tyba.africa</b>.
    </div>
    <div class="footer">
        This payslip was generated electronically and does not require a signature.<br>
        &copy; ${new Date().getFullYear()} Youth Bank. All rights reserved.
    </div>
  </body>
  </html>`;
}

// ------------------------------
// Statement HTML Template
// ------------------------------
function statementTemplate(data) {
  const { userInfo, statementInfo, transactions, companyInfo } = data;

  // Calculations
  const totalFees = transactions
    .filter((t) => t.type_alias === "charge")
    .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0);
  const totalDeposits = transactions
    .filter((t) => t.class === "credit" && t.type_alias !== "charge")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const totalWithdrawals = transactions
    .filter((t) => t.class === "debit" && t.type_alias !== "charge")
    .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0);
  const closingBalance = data.closingBalance;
  const openingBalance = closingBalance + totalWithdrawals + totalFees - totalDeposits;

  const feeReferences = [
    "Notification - SMS - Consumer",
    "Payment - EFT Realtime",
    "Topup - Instant EFT",
    "Topup - Online Card",
    "Cashout - ATM",
    "Payment - EFT Standard",
    "Cashout - Retail"
  ];

  const transactionsHTML = transactions
    .map(t => {
      const isFee = feeReferences.includes(t.reference);
      const isCredit = t.class === "credit";
      const formattedAmount = Math.abs(parseFloat(t.amount)).toFixed(2);

      let amountCell = `<td style="text-align: right;">R 0.00</td>`;
      let feeCell = `<td style="text-align: right;">R 0.00</td>`;

      if (isFee) {
        feeCell = `<td style="text-align: right;">-R ${formattedAmount}</td>`;
      } else {
        amountCell = `<td style="text-align: right;">${isCredit ? "" : "-"}R ${formattedAmount}</td>`;
      }

      return `
        <tr>
            <td>${new Date(t.timestamp).toLocaleDateString()}</td>
            <td>${t.class.charAt(0).toUpperCase() + t.class.slice(1)}</td>
            <td>${t.reference}</td>
            ${amountCell}
            ${feeCell}
        </tr>
      `;
    }).join("");

  return `
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; color: #0A2A18; padding: 40px; }
        .header { display: flex; justify-content: space-between; align-items: center; }
        .header img { width: 180px; }
        .company-info { text-align: right; font-size: 14px; line-height: 1.4; }
        h1 { text-align: center; margin-top: 40px; color: #0E3D26; font-size: 22px; letter-spacing: 0.5px; }
        .info-block { margin-top: 30px; font-size: 15px; line-height: 1.8; }
        .label { font-weight: bold; color: #0E3D26; }
        .summary-box { border: 1px solid #C7C7C7; padding: 18px; margin-top: 30px; background: #fafafa; font-size: 15px; width: 100%; box-sizing: border-box; }
        .summary-row { display: flex; justify-content: space-between; margin-bottom: 6px; }
        table { width: 100%; border-collapse: collapse; margin-top: 35px; font-size: 14px; }
        table th { text-align: left; background: #f2f2f2; padding: 10px; border-bottom: 1px solid #ccc; color: #0E3D26; font-weight: bold; }
        table td { padding: 10px; border-bottom: 1px solid #eee; color: #222; }
        table tr:nth-child(even) { background: #f9f9f9; }
        .notes { margin-top: 40px; font-size: 13px; color: #444; }
        .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #777; border-top: 1px solid #eee; padding-top: 20px; }
      </style>
    </head>
    <body>
        <div class="header">
            <img src="${companyInfo.logoUrl}" />
            <div class="company-info">
                ${companyInfo.companyEmail}<br>
                ${companyInfo.companyWebsite}
            </div>
        </div>
        <h1>ACCOUNT STATEMENT</h1>
        <div class="info-block">
            <div><span class="label">Account Holder:</span> ${userInfo.fullName}</div>
            <div><span class="label">Account Number:</span> ${userInfo.accountNumber}</div>
            <div><span class="label">Statement Period:</span> ${statementInfo.monthYear}</div>
            <div><span class="label">Generated On:</span> ${new Date().toISOString().slice(0, 10)}</div>
        </div>
        <div class="summary-box">
            <div class="summary-row"><span>Opening Balance:</span><span>R ${openingBalance.toFixed(2)}</span></div>
            <div class="summary-row"><span>Total Deposits:</span><span>R ${totalDeposits.toFixed(2)}</span></div>
            <div class="summary-row"><span>Total Withdrawals:</span><span>R ${totalWithdrawals.toFixed(2)}</span></div>
            <div class="summary-row"><span>Total Fees:</span><span>R ${totalFees.toFixed(2)}</span></div>
            <div class="summary-row"><span class="label">Closing Balance:</span><span class="label">R ${closingBalance.toFixed(2)}</span></div>
        </div>
        <table><thead><tr><th>Date</th><th>Type</th><th>Description</th><th style="text-align: right;">Amount (R)</th><th style="text-align: right;">Fee (R)</th></tr></thead><tbody>${transactionsHTML}</tbody></table>
        <div class="notes">
            &bull; For disputes or queries, email <b>${companyInfo.companyEmail}</b>.
        </div>
        <div class="footer">
            This statement was generated electronically and does not require a signature.<br>
            &copy; ${new Date().getFullYear()} ${companyInfo.companyName}. All rights reserved.
        </div>
    </body>
    </html>`;
}

// ------------------------------
// Generate PDF
// ------------------------------
async function generatePdf(templateFunction, data) {
  const browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setContent(templateFunction(data), { waitUntil: "networkidle0" });
  const pdfBuffer = await page.pdf({ format: "A4", printBackground: true, margin: { top: "20mm", bottom: "20mm", left: "20mm", right: "20mm" }});
  await browser.close();
  return pdfBuffer;
}

// ------------------------------
// Send Email
// ------------------------------
async function sendPayslipEmail(to, pdfBuffer, payPeriod, subject, message) {
  const transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    secure: process.env.MAIL_SECURE === "true",
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    tls: {
      rejectUnauthorized: false // Necessary for custom/self-signed certificates
    }
  });

  // Send a single email to the user with a BCC to the payslips address.
  // This is more efficient and treated as a single transaction by the mail server.
  await transporter.sendMail({
    from: `"HR Youth Bank" <hr@tyba.africa>`,
    to,
    subject: subject,
    text: message,
    attachments: [{ filename: `Payslip-${payPeriod}.pdf`, content: pdfBuffer }]
  });
}

// ------------------------------
// API Endpoint
// ------------------------------
app.post("/api/generate-payslip", async (req, res) => {
  try {
    const data = req.body;
    const pdf = await generatePdf(payslipTemplate, data);

    //TO USER
    await sendPayslipEmail(
      data.email, 
      pdf, 
      data.payPeriod, 
      `Your Payslip - ${data.payPeriod}`,
      `Hello, your payslip for ${data.payPeriod} is attached.`);

    //TO PAYSLIPS
    await sendPayslipEmail(
      process.env.MAIL_RECIPIENT_USER, 
      pdf, data.payPeriod, 
      `Payslip for ${data.name} - ${data.payPeriod}`,
      `Hello, ${data.payPeriod} was sent to ${data.name}, email: ${data.email}, mobile number: ${data.mobile}.`);
    
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ------------------------------
// API Endpoint for Bank Statement
// ------------------------------
app.post("/api/generate-statement", async (req, res) => {
  try {
    const data = req.body;
    const pdf = await generatePdf(statementTemplate, data);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Statement-${data.statementInfo.monthYear.replace(" ", "-")}.pdf`);
    res.send(pdf);
  } catch (err) {
    console.error("Statement Generation Error:", err);
    res.status(500).json({ success: false, error: "Failed to generate statement PDF." });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
