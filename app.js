document.addEventListener("DOMContentLoaded", () => {
  // --- STATE MANAGEMENT ---

  // A constant for the currency symbol for easy updates.
  const CURRENCY_SYMBOL = "R";

  // A single object to hold the application's state, replacing React's useState.
  var state = {
    //Overview
    ssoToken: null,
    networkToken: null,
    banks: [],
    currentPage: 1,
    itemsPerPage: 5,
    chartInstance: null,
    cameraStream: null,
    notificationFee: 0,
    reloadEftModal: false,
    //USER
    isLoggedIn: false,
    loggedInUser: null,
    hasBankAccount: false,
    depositReference: "",
    availableBalance: 0,
    totalBalance: 0,
    depositAmount: 0,
    requestAmount: 0,
    cashOutAmount: 0,
    topupAmount: 0,
    accountNumber: "",
    bankAccounts: [],
    kycDetails: {},
    transactions: [],
    recipients: [],
    recipientSNSI: "",
    msisdn: "",
    snsi: "",
  };

  const chargeComponents = {
    cardTopup: "express.wallet.transaction.topup.online_card",
    eftTopUp: "express.wallet.transaction.topup.instant_eft",
    atmCashout: "express.wallet.transaction.cashout.atm",
    retailCashout: "express.wallet.transaction.cashout.retail",
    send: "express.wallet.transaction.transfer",
    standardPayment: "express.wallet.transaction.payment.standard",
    realtimePayment: "express.wallet.transaction.payment.realtime",
    notification: "notification",
  };

  const paymentService = {
    standard: "standard",
    immediate: "realtime",
  };

  // --- MOCK DATA (To be replaced by API calls) ---
  const chartData = [
    { name: "Mon", uv: 40 },
    { name: "Tue", uv: 50 },
    { name: "Wed", uv: 60 },
    { name: "Thu", uv: 45 },
    { name: "Fri", uv: 80 },
    { name: "Sat", uv: 75 },
    { name: "Sun", uv: 90 },
  ];
  const transactionData = [
    {
      id: 1,
      type: "charge",
      description: "Notification - SMS - Consumer",
      date: "Last Saturday 10:25 PM",
      amount: -0.24,
    },
    {
      id: 2,
      type: "topup",
      description: "Top Up - Online Card",
      date: "Last Saturday 9:15 PM",
      amount: -10.2,
    },
    {
      id: 3,
      type: "topup",
      description: "Digital Wallet Account Top Up",
      date: "Last Saturday 6:00 PM",
      amount: 600.0,
    },
    {
      id: 4,
      type: "charge",
      description: "Top Up - Online Card",
      date: "Tue, Jun 12 10:25 PM",
      amount: -4.45,
    },
    {
      id: 5,
      type: "topup",
      description: "Digital Wallet Account Top Up",
      date: "Tue, Jun 12 10:25 PM",
      amount: 100.0,
    },
    {
      id: 6,
      type: "charge",
      description: "Notification - SMS - Consumer",
      date: "Tue, Jun 12 10:25 PM",
      amount: -0.24,
    },
    {
      id: 7,
      type: "charge",
      description: "Top Up - Online Card",
      date: "Tue, Jun 12 10:25 PM",
      amount: -10.2,
    },
  ];

  //STORAGE KEYS
  const ssoTokenKey = "ssoTokenKey";
  const networkTokenKey = "networkTokenKey";

  // --- API SERVICE LAYER (Backend Integration Preparation) ---
  // This section centralizes all future API calls.
  // For now, it simulates API calls with mock data and promises.
  const API_BASE_URL = "/api/v1"; // Placeholder for your actual API endpoint

  const api = {
    /**
     * Simulates fetching chart data.
     * @param {string} authToken - The user's authentication token.
     * @returns {Promise<Array<object>>}
     */
    getChartData: (authToken) => {
      return new Promise((resolve) => {
        setTimeout(() => resolve([...chartData]), 500);
      });
    },
    // Add other API methods here (e.g., signup, topUp, sendMoney)
  };

  // --- DOM ELEMENT SELECTORS ---
  const elements = {
    loginPage: document.getElementById("login-page"),
    dashboardPage: document.getElementById("dashboard-page"),
    loginForm: document.getElementById("login-form"),
    identifierInput: document.getElementById("identifier"),
    passwordInput: document.getElementById("password"),
    togglePasswordButton: document.getElementById("toggle-password"),
    logoutButton: document.getElementById("logout-button"),
    userIdentifierDisplay: document.getElementById("user-identifier"),
    dashboardContent: document.getElementById("dashboard-content"),
    userBalanceDisplay: document.getElementById("user-balance"),
    actionButtonsContainer: document.getElementById("action-buttons-container"),
    transactionListContainer: document.getElementById(
      "transaction-list-container"
    ),
    paginationContainer: document.getElementById("pagination-container"),
    chartCanvas: document.getElementById("transaction-chart"),
    profileModal: document.getElementById("profile-modal"),
    topUpModal: document.getElementById("top-up-modal"),
    topUpIframeModal: document.getElementById("top-up-iframe-modal"),
    openProfileModalButton: document.getElementById(
      "open-profile-modal-button"
    ),
    openWalletModalButton: document.getElementById("open-wallet-modal-button"),
    cardOptionsModal: document.getElementById("card-options-modal"),
    copyButton: document.getElementById("copy-button"),
    openSignupModalLink: document.getElementById("open-signup-modal-link"),
    signupModal: document.getElementById("signup-modal"),
    openForgotPasswordModalLink: document.getElementById(
      "open-forgot-password-modal-link"
    ),
    forgotPasswordModal: document.getElementById("forgot-password-modal"),
    purchaseConfirmationModal: document.getElementById(
      "purchase-confirmation-modal"
    ),
    cardDetailsModal: document.getElementById("card-details-modal"),
    instantEftModal: document.getElementById("instant-eft-modal"),

    // --- SignUp/Login Error Modals  ---
    signupErrorModal: document.getElementById("signup-error-modal"),
    signupErrorModalTitle: document.getElementById("signup-error-modal-title"),
    signupErrorModalMessage: document.getElementById(
      "signup-error-modal-message"
    ),
    signupErrorModalCloseBtn: document.getElementById(
      "signup-error-modal-close"
    ),

    loginErrorModal: document.getElementById("login-error-modal"),
    loginErrorModalTitle: document.getElementById("login-error-modal-title"),
    loginErrorModalMessage: document.getElementById(
      "login-error-modal-message"
    ),
    loginErrorModalCloseBtn: document.getElementById("login-error-modal-close"),

    recipientsModal: document.getElementById("recipients-modal"),
    selectRecipientModal: document.getElementById("select-recipient-modal"),
    transactionsSection: document.getElementById("transactions-section"),
    createBankAccountModal: document.getElementById(
      "create-bank-account-modal"
    ),

    recipientSelectedBank: document.getElementById("recipient-bank-name"),
    recipientSelectedBranchCode: document.getElementById(
      "recipient-branch-code"
    ),

    eftRecipientSelected: document.getElementById("eft-payment-recipient"),

    // --- SignUp/Login Modals  ---
    signedUpModal: document.getElementById("signup-success-modal"),
    signedUpModalTitle: document.getElementById("signup-success-modal-title"),
    signedUpModalMessage: document.getElementById(
      "signup-success-modal-message"
    ),
    signedUpModalCloseBtn: document.getElementById(
      "signup-success-modal-close"
    ),

    loginModal: document.getElementById("login-success-modal"),
    loginModalTitle: document.getElementById("login-success-modal-title"),
    loginModalMessage: document.getElementById("login-success-modal-message"),
    loginModalCloseBtn: document.getElementById("login-success-modal-close"),
  };
  elements.atmPhoneModal = document.getElementById("atm-phone-modal");
  elements.requestModal = document.getElementById("request-modal");
  elements.requestFromMobileModal = document.getElementById(
    "request-from-mobile-modal"
  );
  elements.requestQrCodeModal = document.getElementById(
    "request-qr-code-modal"
  );
  elements.tapToPayModal = document.getElementById("tap-to-pay-modal");
  elements.atmInstructionsModal = document.getElementById(
    "atm-instructions-modal"
  );
  elements.generateQrModal = document.getElementById("generate-qr-modal");
  elements.qrScannerModal = document.getElementById("qr-scanner-modal");
  elements.atmLoadingModal = document.getElementById("atm-loading-modal");

  // New Cash Out Modals
  elements.atmCashOutDetailsModal = document.getElementById(
    "atm-cash-out-details-modal"
  );
  elements.retailCashOutDetailsModal = document.getElementById(
    "retail-cash-out-details-modal"
  );
  elements.eftPaymentModal = document.getElementById("eft-payment-modal");

  // Hide modals initially
  elements.signupErrorModal.classList.add("hidden");
  elements.signedUpModal.classList.add("hidden");
  elements.loginErrorModal.classList.add("hidden");
  elements.loginModal.classList.add("hidden");

  // --- ERROR MODALS FUNCTIONS ---
  function showSignupErrorModal(title, message) {
    elements.signupErrorModalTitle.textContent = title || "Error";
    elements.signupErrorModalMessage.textContent =
      message || "Something went wrong";
    elements.signupErrorModal.classList.remove("hidden");
    setTimeout(() => {
      elements.signupErrorModal.classList.add("hidden");
    }, 10000);
  }

  function showLoginErrorModal(title, message) {
    elements.loginErrorModalTitle.textContent = title || "Error";
    elements.loginErrorModalMessage.textContent =
      message || "Something went wrong";
    elements.loginErrorModal.classList.remove("hidden");
    setTimeout(() => {
      elements.loginErrorModal.classList.add("hidden");
    }, 5000);
  }

  function hideSignupErrorModal() {
    elements.signupErrorModal.classList.add("hidden");
  }

  function hideLoginErrorModal() {
    elements.signupErrorModal.classList.add("hidden");
  }

  elements.signupErrorModalCloseBtn.addEventListener(
    "click",
    hideSignupErrorModal
  );
  elements.loginErrorModalCloseBtn.addEventListener(
    "click",
    hideLoginErrorModal
  );

  /**
   * Validates and formats a South African mobile number.
   * Removes spaces, handles '0' and '+27' prefixes, and validates length to 11 digits.
   *
   * @param {string} mobileNumber - The raw mobileNumber string.
   * @returns {string} The validated 11-digit number (e.g., "27111111111") or an empty string "" if validation fails.
   */
  function validateMobileNumber(mobileNumber) {
    if (!mobileNumber || typeof mobileNumber !== "string") {
      return "";
    }

    let cleanedNumber = mobileNumber.replace(/\s/g, "");

    if (cleanedNumber.startsWith("+27")) {
      cleanedNumber = cleanedNumber.substring(1);
    } else if (cleanedNumber.startsWith("0")) {
      cleanedNumber = "27" + cleanedNumber.substring(1);
    }

    const isValidLength = cleanedNumber.length === 11;
    const containsOnlyDigits = /^\d+$/.test(cleanedNumber);

    if (isValidLength && containsOnlyDigits) {
      return cleanedNumber;
    } else {
      return "";
    }
  }

  /**
   * Handles the 'blur' event to validate the mobile number input.
   */
  async function validateMobileNumberOnBlur(mobileElement, mobileErrorElement) {
    const inputValue = mobileElement.value;
    const validatedNumber = validateMobileNumber(inputValue);

    if (validatedNumber) {
      mobileErrorElement.classList.add("hidden");
      mobileElement.classList.remove("border-red-500");
    } else {
      mobileErrorElement.classList.remove("hidden");
      mobileElement.classList.add("border-red-500");
    }
  }

  /**
   * Handles the 'blur' event to amount computation fee.
   */
  async function getAmountFee(
    amountElement,
    availableBalance,
    computation,
    feedbackElement,
    debit = true
  ) {
    feedbackElement.classList.remove("hidden");
    const amount = parseFloat(amountElement.value);

    if (!amount || amount < 1) {
      const error = "Please enter a valid amount";
      feedbackElement.classList.add("amount-computation-error");
      feedbackElement.textContent = error;
    } else {
      feedbackElement.classList.remove("amount-computation-error");
      feedbackElement.textContent = "";
      if (debit) {
        const chargeContent = await chargeFee(amount, computation);

        if (chargeContent?.data?.total) {
          const charge =
            parseFloat(chargeContent.data.total) + state.notificationFee;
          const total = amount + charge + state.notificationFee;
          const canTransact = total < availableBalance;

          if (canTransact) {
            feedbackElement.classList.remove("amount-computation-error");
          } else {
            feedbackElement.classList.add("amount-computation-error");
            feedbackElement.textContent = `Transaction fee: ${CURRENCY_SYMBOL}${charge.toFixed(
              2
            )}. ${
              canTransact
                ? `You will be charged ${CURRENCY_SYMBOL}${total.toFixed(2)}`
                : `\nYou have insufficient funds to transact ${CURRENCY_SYMBOL}${total.toFixed(
                    2
                  )}`
            }.`;
          }

          // feedbackElement.textContent = `Transaction fee: ${CURRENCY_SYMBOL}${charge.toFixed(
          //   2
          // )}. ${
          //   canTransact
          //     ? `You will be charged ${CURRENCY_SYMBOL}${total.toFixed(2)}`
          //     : `\nYou have insufficient funds to transact ${CURRENCY_SYMBOL}${total.toFixed(
          //         2
          //       )}`
          // }.`;
        } else {
          feedbackElement.classList.add("hidden");
          showToast(
            `Cannot compute transaction fee. ${chargeContent.error}`,
            true
          );
        }
      }
    }
  }

  function resetAmountComputationFee(element) {
    element.classList.add("hidden");
    element.textContent = "";
  }

  async function chargeFee(amount, computation) {
    const chargeRes = await fetch("/charge", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${state.networkToken}`,
      },
      body: JSON.stringify({
        payload: {
          amount: amount,
          computation: computation,
        },
      }),
    });

    return await chargeRes.json();
  }

  // --- AUTH MODALS FUNCTIONS ---
  function showSignupSuccessModal(title, message) {
    elements.signedUpModalTitle.textContent = title || "Successfully Registred";
    elements.signedUpModalMessage.textContent =
      message || "You may proceed to login.";
    elements.signedUpModal.classList.remove("hidden");
    setTimeout(() => {
      elements.signedUpModal.classList.add("hidden");
    }, 5000);
  }

  function showLoginSuccessModal(title, message) {
    elements.loginModalTitle.textContent = title || "Logged In";
    elements.loginModalMessage.textContent =
      message || "Explore available options";
    elements.loginModal.classList.remove("hidden");
    setTimeout(() => {
      elements.loginModal.classList.add("hidden");
    }, 5000);
  }

  function hideSignpSuccessModal() {
    elements.signedUpModal.classList.add("hidden");
  }

  function hideLoginSuccessModal() {
    elements.loginModal.classList.add("hidden");
  }

  elements.signedUpModalCloseBtn.addEventListener(
    "click",
    hideSignpSuccessModal
  );
  elements.loginModalCloseBtn.addEventListener("click", hideLoginSuccessModal);

  //Login function
  async function login(identifier, password) {
    try {
      const loginRes = await fetch("/user/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier, password: password }),
      });

      const loginContent = await loginRes.json();

      if (loginContent?.error) {
        showLoginErrorModal("Could not login", loginContent.error);
        return;
      } else {
        localStorage.clear();

        state.ssoToken = loginContent.data.access.token;
        localStorage.setItem(ssoTokenKey, state.ssoToken);

        await loginSession(loginContent.data.message);
      }
    } catch (error) {
      console.error("Error during login:", error.message);
      throw error;
    }
  }

  async function loginSession(message) {
    const sessionRes = await fetch("/user/session", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${state.ssoToken}`,
      },
    });

    const sessionContent = await sessionRes.json();
    if (sessionContent?.data) {
      state.msisdn = sessionContent.data.msisdn;
      state.snsi = sessionContent.data.snsi;

      const walletRes = await fetch("/wallet/check", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${state.ssoToken}`,
          msisdn: state.msisdn,
        },
      });

      const walletContent = await walletRes.json();

      if (walletContent?.data) {
        state.accountNumber = walletContent.data.account_number;

        if (walletContent.data?.state == "open") {
          state.kycDetails = walletContent.data.abstract;
          state.availableBalance = parseFloat(walletContent.data.available);
          state.totalBalance = parseFloat(walletContent.data.balance);
          state.depositReference = walletContent.data.deposit_reference;
          state.bankAccounts.push(walletContent.data.account_number);
          state.hasBankAccount = true;
          await getTransactions();
        }
      }

      if (state.networkToken == null) {
        const networkRes = await fetch("/network/authentication", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "*/*",
          },
        });

        const networkContent = await networkRes.json();
        if (networkContent?.data) {
          state.networkToken = networkContent.data.access.token;
          localStorage.setItem(networkTokenKey, state.networkToken);
        } else {
          showLoginErrorModal("Could not login", networkContent.error);
          return;
        }
      }

      const banksRes = await fetch("/banks", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${state.networkToken}`,
        },
      });

      const banksContent = await banksRes.json();
      if (banksContent?.data) {
        state.banks = banksContent.data;
      } else {
        showLoginErrorModal("Could not login", banksContent.error);
        return;
      }

      const notificationChargeContent = await chargeFee(
        1,
        chargeComponents.notification
      );
      if (notificationChargeContent?.data?.total) {
        state.notificationFee = parseFloat(
          notificationChargeContent.data.total
        );
      } else {
        showLoginErrorModal("Could not login", notificationChargeContent.error);
        return;
      }

      await getRecipients();

      const user = {
        firstName: sessionContent.data.first_name,
        lastName: sessionContent.data.last_name,
        email: sessionContent.data.email,
        msisdn: sessionContent.data.msisdn,
        snsi: sessionContent.data.snsi,
        ssoToken: state.ssoToken,
        depositReference: state.depositReference,
        balance: state.availableBalance,
        bankAccounts: state.bankAccounts,
        recipients: state.recipients,
        hasBankAccount: state.hasBankAccount,
        kycDetails: state.kycDetails,
        transactions: state.transactions,
      };

      state.loggedInUser = user;
      state.isLoggedIn = true;

      showLoginSuccessModal("Logged In", message);
      updateDashboardUI();
    } else {
      showLoginErrorModal("Could not login", sessionContent.error);
      return;
    }
  }

  // ==== SEND PAYSLIP REQUEST
  const requestPayslipButton = document.getElementById(
    "request-payslip-button"
  );
  const payslipDateInput = document.getElementById("payslip-date");
  const requestPayslipModal = document.getElementById("request-payslip-modal");

  // A function to show toast notifications (assuming it exists in app.js or similar)
  // const showToast = (message, isError = false) => {
  //   const toast = document.getElementById("toast-notification");
  //   const toastMessage = document.getElementById("toast-message");

  //   toastMessage.textContent = message;
  //   toast.classList.remove("hidden", "opacity-0");

  //   if (isError) {
  //     toast.classList.remove("toast-success");
  //     toast.classList.add("toast-glossy", "toast-error");
  //   } else {
  //     toast.classList.remove("toast-error");
  //     toast.classList.add("toast-glossy", "toast-success");
  //   }

  //   setTimeout(() => {
  //     toast.classList.add("opacity-0");
  //     setTimeout(() => toast.classList.add("hidden"), 300);
  //   }, 5000);
  // };

  requestPayslipButton.addEventListener("click", async (event) => {
    event.preventDefault();

    const userEmail = document.getElementById("profile-email").value;
    const userFirstName = document.getElementById("profile-first-name").value;
    const userLastName = document.getElementById("profile-last-name").value;
    const payslipDate = payslipDateInput.value; // Format: YYYY-MM

    if (!payslipDate) {
      showToast("Please select a payslip date.", true);
      return;
    }

    const [year, month] = payslipDate.split("-");
    const date = new Date(year, month - 1);
    const payPeriod = date.toLocaleString("default", {
      month: "long",
      year: "numeric",
    });

    showToast("Requesting your payslip...");

    try {
      const basicStipend = 2000;
      const taxAmount = basicStipend * 0.15; // 15% of Basic Stipend
      const uifAmount = basicStipend * 0.02;   // 2% of Basic Stipend

      const response = await fetch("/api/generate-payslip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${state.loggedInUser.firstName} ${state.loggedInUser.lastName}`,
          mobile: `${state.loggedInUser.msisdn}`,
          email: state.loggedInUser.email,
          payPeriod: payPeriod,
          earnings: [
            { label: "Basic Stipend", amount: basicStipend }
          ],
          deductions: [
            { label: "Tax", amount: taxAmount },
            { label: "UIF", amount: uifAmount }
          ],
        }),
      });

      const result = await response.json();

      if (result.success) {
        showToast("Payslip has been emailed to you.");
        requestPayslipModal.classList.add("hidden");
      } else {
        throw new Error(result.error || "Failed to generate payslip.");
      }
    } catch (error) {
      console.error("Payslip Request Error:", error);
      showToast(`Error: ${error.message}`, true);
    }
  });

  // ====

  // --- RENDER FUNCTIONS ---

  async function getWallet() {
    const walletRes = await fetch("/wallet/check", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${state.ssoToken}`,
        msisdn: state.loggedInUser.msisdn,
      },
    });

    const walletResponse = await walletRes.json();

    if (walletResponse?.data) {
      state.accountNumber = walletResponse.data.account_number;
      state.availableBalance = parseFloat(walletResponse.data.available);
      state.totalBalance = parseFloat(walletResponse.data.balance);
      state.loggedInUser.balance = state.availableBalance;
      elements.userBalanceDisplay.textContent = state.availableBalance;

      await getTransactions();
    }
  }

  async function getRecipients() {
    const recipientsRes = await fetch("/recipients", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${state.networkToken}`,
        snsi: state.snsi,
      },
    });

    const recipientsContent = await recipientsRes.json();
    if (recipientsContent?.data) {
      state.recipients = recipientsContent.data;

      if (state.recipients.length > 0) {
        populateRecipientsDropdown();
      }
    }
  }

  async function getTransactions() {
    const transactionsRes = await fetch("/wallet/transactions", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${state.ssoToken}`,
        msisdn: state.msisdn,
      },
    });

    const transactionsContent = await transactionsRes.json();

    if (transactionsContent?.data) {
      state.transactions = transactionsContent.data;
      elements.transactionsSection.classList.remove("hidden");
    }
  }

  /**
   * Creates and renders the main action buttons on the dashboard.
   */
  const renderActionButtons = () => {
    const actions = [
      { label: "Top Up", icon: "arrow-up-circle", modalId: "top-up-modal" },
      {
        label: "Cash Out",
        icon: "arrow-down-circle",
        modalId: "cash-out-modal",
      },
      // { label: "Buy", icon: "shopping-cart", modalId: "buy-modal" },
      { label: "Pay", icon: "credit-card", modalId: "pay-modal" },
      // { label: "Send", icon: "send", modalId: "send-modal" },
      // { label: "Request", icon: "handshake", modalId: "request-modal" },
      {
        label: "Recipients",
        icon: "users",
        modalId: "recipients-modal",
      },
      {
        label: "Request Payslip",
        icon: "file-text",
        modalId: "request-payslip-modal",
      },
    ];
    const hasBankAccount = state.hasBankAccount;

    elements.actionButtonsContainer.innerHTML = ""; // Clear existing buttons
    actions.forEach((action) => {
      const button = document.createElement("button");
      button.className =
        "flex-1 flex flex-col items-center justify-center text-center p-2 sm:p-4 bg-[#8f6b5f] hover:bg-[#7a5a4f] text-white rounded-xl shadow-lg transition-colors duration-200";
      button.innerHTML = `
                <i data-lucide="${action.icon}" class="w-6 h-6 sm:w-8 sm:h-8 mb-1"></i>
                <span class="mt-1 text-xs sm:text-sm font-medium">${action.label}</span>
            `;

      if (!hasBankAccount) {
        button.classList.add("opacity-50", "cursor-not-allowed");
        button.title = "Create a bank account to enable transactions";
      }

      button.addEventListener("click", () => {
        if (!hasBankAccount) {
          alert("Please create a bank account first to use this feature.");
          return;
        }

        const modal = document.getElementById(action.modalId);
        if (modal) {
          // Pass the identifier to the modal before opening
          const identifierInput = modal.querySelector(
            ".modal-identifier-input"
          );
          if (identifierInput) {
            identifierInput.value = `${state.loggedInUser.firstName} ${state.loggedInUser.lastName}`;
          }
          openModal(modal);
        } else {
          console.warn(`Modal with ID ${action.modalId} not found.`);
        }
      });
      elements.actionButtonsContainer.appendChild(button);
    });
    lucide.createIcons(); // Re-render icons after adding them to the DOM
  };

  /**
   * Handles the creation of a new bank account for the logged-in user.
   * @param {object} accountDetails - The details of the new bank account.
   */
  const handleCreateBankAccount = async (accountDetails) => {
    if (!state.loggedInUser) {
      alert("Error: No user is logged in.");
      return;
    }

    if (!state.loggedInUser.bankAccounts) {
      state.loggedInUser.bankAccounts = [];
    }
    if (!state.loggedInUser.kycDetails) {
      state.loggedInUser.kycDetails = {};
    }

    const createWalletRes = await fetch("/wallet/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${state.ssoToken}`,
      },
      body: JSON.stringify({ payload: accountDetails }),
    });

    const walletCreationRes = await createWalletRes.json();

    if (walletCreationRes?.error) {
      showToast(`Failed to create account. ${walletCreationRes.error}`, true);
    } else {
      const accountNumber = walletCreationRes.data.account_number;
      state.loggedInUser.bankAccounts.push(accountNumber);
      state.bankAccounts.push(accountNumber);
      state.loggedInUser.kycDetails = accountDetails;
      state.kycDetails = accountDetails;

      state.hasBankAccount = true;
      await getWallet();
      updateDashboardUI();

      closeModal(elements.createBankAccountModal);
      document.getElementById("create-bank-account-form").reset();
      showToast(
        "Your bank account is created and KYC is submitted for review!"
      );
    }
  };

  /**
   * Updates the entire dashboard UI based on the current state.
   */
  const updateDashboardUI = () => {
    elements.userIdentifierDisplay.textContent =
      state.loggedInUser.email || state.loggedInUser.mobile;

    elements.userBalanceDisplay.textContent = `${CURRENCY_SYMBOL}${state.availableBalance}`;

    elements.loginPage.classList.add("hidden");
    elements.dashboardPage.classList.remove("hidden");

    populateBankDropdown();
    elements.recipientSelectedBank.addEventListener("change", handleBankChange);

    const prompt = document.getElementById("create-account-prompt");

    if (state.hasBankAccount) {
      console.log(`transactions: ${JSON.stringify(state.transactions)}`);
      console.log(`transactions length: ${state.transactions.length}`);
      if (state.transactions && state.transactions.length) {
        elements.transactionsSection.classList.remove("hidden");
      } else {
        elements.transactionsSection.classList.add("hidden");
      }

      prompt.classList.add("hidden");

      renderTransactionList();
      renderPagination();
      // if (elements.chartCanvas) {
      //   // renderChart(); // This function is async, consider how to handle it
      // }
    } else {
      elements.transactionsSection.classList.add("hidden");
      prompt.classList.remove("hidden");
    }
    renderActionButtons(); // Always render buttons to reflect enabled/disabled state
  };

  /**
   * Populates the bank selection dropdown from the state.banks array.
   */
  function populateBankDropdown() {
    elements.recipientSelectedBank.innerHTML =
      '<option value="">Select a bank</option>';

    state.banks.forEach((bank) => {
      const option = document.createElement("option");
      option.value = bank.branch_code;
      option.textContent = bank.name;
      elements.recipientSelectedBank.appendChild(option);
    });
  }

  /**
   * Populates the recipients selection dropdown from the state.recipients array.
   */
  function populateRecipientsDropdown() {
    elements.eftRecipientSelected.innerHTML =
      '<option value="">Select a recipient</option>';

    state.recipients.forEach((recipient) => {
      const option = document.createElement("option");
      option.value = recipient.snsi;
      option.textContent = recipient.name;
      elements.eftRecipientSelected.appendChild(option);
    });
  }

  /**
   * Handles the change event for the bank dropdown.
   * Sets the branch code input and enables it.
   */
  function handleBankChange() {
    const selectedBranchCode = elements.recipientSelectedBank.value;

    if (selectedBranchCode) {
      elements.recipientSelectedBranchCode.value = selectedBranchCode;
    } else {
      elements.recipientSelectedBranchCode.value = "";
    }
  }

  /**
   * Creates the HTML for a single transaction item.
   * @param {object} transaction - The transaction data object.
   * @returns {string} - The HTML string for the transaction item.
   */
  const createTransactionItemHTML = (transaction) => {
    const isDebit = transaction.class === "debit";
    const amountColor = !isDebit ? "text-green-600" : "text-red-600";
    const iconBg = !isDebit ? "bg-green-100" : "bg-red-100";
    const iconColor = !isDebit ? "text-green-600" : "text-red-600";
    const icon = !isDebit ? "arrow-up-circle" : "arrow-down-circle";

    return `
            <div class="flex items-center justify-between p-4 bg-white rounded-xl shadow-md border border-gray-200">
                <div class="flex items-center space-x-4">
                    <div class="p-2 rounded-full ${iconBg} ${iconColor}">
                        <i data-lucide="${icon}" class="w-6 h-6"></i>
                    </div>
                    <div>
                        <h4 class="text-gray-800 font-medium">${
                          transaction.reference
                        }</h4>
                        <p class="text-sm text-gray-500 mt-1">${formatToLocalDatetime(
                          transaction.timestamp
                        )}</p>
                    </div>
                </div>
                <div class="flex flex-col items-end">
                    <span class="font-bold ${amountColor}">${CURRENCY_SYMBOL}${Math.abs(
      transaction.amount
    ).toFixed(2)}</span>
                    <span class="text-xs text-gray-500 mt-1">${
                      transaction.class
                    }</span>
                </div>
            </div>
        `;
  };

  function formatToLocalDatetime(isoString) {
    const dateObj = new Date(isoString);

    // Get components in local time zone
    const dayName = dateObj.toLocaleDateString(undefined, { weekday: "short" });
    const monthName = dateObj.toLocaleDateString(undefined, { month: "short" });
    const dayOfMonth = dateObj.getDate();

    // Get hours and minutes, ensuring leading zeros (padstart is modern JS)
    const hours = dateObj.getHours().toString().padStart(2, "0");
    const minutes = dateObj.getMinutes().toString().padStart(2, "0");

    return `${dayName}, ${monthName} ${dayOfMonth} ${hours}:${minutes}`;
  }

  /**
   * Renders the list of transactions for the current page.
   */
  const renderTransactionList = () => {
    const { currentPage, itemsPerPage } = state;
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentTransactions = state.transactions
      .filter((t) => t.type_alias !== "charge")
      .slice(indexOfFirstItem, indexOfLastItem);

    elements.transactionListContainer.innerHTML = currentTransactions
      .map(createTransactionItemHTML)
      .join("");
    lucide.createIcons();
  };

  /**
   * Renders the pagination controls.
   */
  const renderPagination = () => {
    const totalPages = Math.ceil(
      state.transactions.length / state.itemsPerPage
    );
    if (totalPages <= 1) {
      elements.paginationContainer.innerHTML = "";
      return;
    }

    let paginationHTML = `
            <button data-page="${
              state.currentPage - 1
            }" class="pagination-arrow p-2 bg-[#8f6b5f] text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed" ${
      state.currentPage === 1 ? "disabled" : ""
    }>
                <i data-lucide="arrow-left" class="w-5 h-5"></i>
            </button>
        `;

    for (let i = 1; i <= totalPages; i++) {
      const isActive = i === state.currentPage;
      paginationHTML += `
                <button data-page="${i}" class="pagination-number px-4 py-2 rounded-full font-bold ${
        isActive
          ? "bg-[#8f6b5f] text-white"
          : "bg-white text-gray-800 hover:bg-gray-200"
      }">
                    ${i}
                </button>
            `;
    }

    paginationHTML += `
            <button data-page="${
              state.currentPage + 1
            }" class="pagination-arrow p-2 bg-[#8f6b5f] text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed" ${
      state.currentPage === totalPages ? "disabled" : ""
    }>
                <i data-lucide="arrow-right" class="w-5 h-5"></i>
            </button>
        `;

    elements.paginationContainer.innerHTML = paginationHTML;
    lucide.createIcons();

    // Add event listeners to the new buttons
    document
      .querySelectorAll(".pagination-arrow, .pagination-number")
      .forEach((button) => {
        button.addEventListener("click", (e) => {
          const page = parseInt(e.currentTarget.dataset.page, 10);
          paginate(page);
        });
      });
  };

  /**
   * Renders the transaction chart using Chart.js.
   */
  const renderChart = async () => {
    if (state.chartInstance) {
      state.chartInstance.destroy();
    }
    // In a real app, you'd fetch this data.
    const dataForChart = await api.getChartData(state.authToken);
    const ctx = elements.chartCanvas.getContext("2d");
    state.chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels: dataForChart.map((d) => d.name),
        datasets: [
          {
            label: "Transactions",
            data: dataForChart.map((d) => d.uv),
            borderColor: "#8f6b5f",
            backgroundColor: "rgba(65, 51, 60, 0.1)",
            borderWidth: 2,
            tension: 0.4,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "white",
            titleColor: "black",
            bodyColor: "black",
            borderColor: "#8f6b5f",
            borderWidth: 1,
          },
        },
        scales: {
          y: { beginAtZero: true },
        },
      },
    });
  };

  /**
   * Generates a random 10-digit voucher number.
   * @returns {string}
   */
  const generateVoucherNumber = () => {
    return Math.random().toString().slice(2, 12);
  };

  /**
   * Generates a random 4-digit PIN.
   * @returns {string}
   */
  const generatePIN = () => {
    return Math.floor(1000 + Math.random() * 9000).toString();
  };

  /**
   * Generates a unique N-digit string.
   * @param {number} length - The desired length of the string.
   * @returns {string}
   */
  const generateRandomDigits = (length) => {
    let result = "";
    const characters = "0123456789";
    for (let i = 0; i < length; i++) {
      result += characters.charAt(
        Math.floor(Math.random() * characters.length)
      );
    }
    return result;
  };

  /**
   * Generates and populates the ATM withdrawal instructions modal.
   * @param {string} recipientPhoneNumber - The phone number to display for FNB.
   */
  const populateAtmInstructions = (recipientPhoneNumber) => {
    // FNB
    document.getElementById("fnb-ewallet-pin").textContent =
      generateRandomDigits(5);
    document.getElementById("fnb-mobile-number").textContent =
      recipientPhoneNumber;

    // Nedbank
    document.getElementById("nedbank-voucher").textContent =
      generateRandomDigits(10);
    document.getElementById("nedbank-pin").textContent =
      generateRandomDigits(4);

    // Standard Bank
    const sbVoucherRaw = generateRandomDigits(10);
    const sbVoucherFormatted = `${sbVoucherRaw.slice(
      0,
      2
    )}_${sbVoucherRaw.slice(2, 6)}_${sbVoucherRaw.slice(6)}`;
    document.getElementById("standard-bank-voucher").textContent =
      sbVoucherFormatted;
    document.getElementById("standard-bank-pin").textContent =
      generateRandomDigits(4);
  };

  /**
   * Handles the login process.
   * @param {string} identifier - The user's identifier (email/mobile).
   * @param {string} password - The user's password.
   */
  const handleLogin = async (identifier, password) => {
    try {
      // Show a loading state on the login button
      const loginButton = elements.loginForm.querySelector(
        'button[type="submit"]'
      );
      loginButton.disabled = true;
      loginButton.textContent = "Signing In...";

      state.ssoToken = localStorage.getItem(ssoTokenKey);
      state.networkToken = localStorage.getItem(networkTokenKey);

      if (state.ssoToken !== null) {
        await loginSession("Successfully logged in.");
      } else {
        await login(identifier, password);
      }
    } catch (error) {
      showSignupErrorModal(
        "Login Error",
        error.message || "Login failed. Please try again."
      );
    } finally {
      // Reset login button state
      const loginButton = elements.loginForm.querySelector(
        'button[type="submit"]'
      );
      loginButton.disabled = false;
      loginButton.textContent = "Sign In";
    }
  };

  /**
   * Handles the logout process.
   */
  const handleLogout = () => {
    state = {
      //Overview
      ssoToken: null,
      networkToken: null,
      banks: [],
      currentPage: 1,
      itemsPerPage: 5,
      chartInstance: null,
      cameraStream: null,
      notificationFee: 0,
      reloadEftModal: false,
      //USER
      isLoggedIn: false,
      loggedInUser: null,
      hasBankAccount: false,
      depositReference: "",
      availableBalance: 0,
      totalBalance: 0,
      depositAmount: 0,
      requestAmount: 0,
      cashOutAmount: 0,
      topupAmount: 0,
      accountNumber: "",
      bankAccounts: [],
      kycDetails: {},
      transactions: [],
      recipients: [],
      recipientSNSI: "",
      msisdn: "",
      snsi: "",
    };

    localStorage.clear();

    elements.loginForm.reset();
    elements.dashboardPage.classList.add("hidden");
    elements.loginPage.classList.remove("hidden");
  };

  /**
   * Changes the current page and re-renders the transaction list and pagination.
   * @param {number} pageNumber - The page to navigate to.
   */
  const paginate = (pageNumber) => {
    state.currentPage = pageNumber;
    renderTransactionList();
    renderPagination();
  };

  /**
   * Opens a modal dialog.
   * @param {HTMLElement} modalElement - The modal element to open.
   */
  const openModal = (modalElement) => {
    if (modalElement) modalElement.classList.remove("hidden");
  };

  /**
   * Closes a modal dialog.
   * @param {HTMLElement} modalElement - The modal element to close.
   */
  const closeModal = (modalElement) => {
    if (modalElement) {
      modalElement.classList.add("hidden");
      // Reset cash-out modal when it's closed
      // Reset profile modal when it's closed
      if (modalElement.id === "profile-modal") {
        resetProfileModal();
      }
      // Reset send modal when it's closed
      if (modalElement.id === "send-modal") {
        resetSendModal();
      }
      // Stop camera when QR modal is closed
      if (modalElement.id === "qr-scanner-modal") stopCamera();
    }
  };

  /**
   * Resets the Send Money modal to its initial state.
   */
  const resetSendModal = () => {
    const sendModal = document.getElementById("send-modal");
    if (!sendModal) return;
    sendModal.querySelector("#send-form-view").classList.remove("hidden");
    sendModal.querySelector("#send-success-view").classList.add("hidden");
    const form = sendModal.querySelector("#send-money-form");
    if (form) form.reset();
  };

  /**
   * Shows a toast notification.
   * @param {string} message - The message to display.
   */
  const showToast = (message, error = false) => {
    const toast = document.getElementById("toast-notification");
    const toastMessage = document.getElementById("toast-message");
    if (!toast || !toastMessage) return;

    if (error) {
      toast.classList.remove("toast-success");
      toast.classList.add("toast-glossy", "toast-error");
    } else {
      toast.classList.remove("toast-error");
      toast.classList.add("toast-glossy", "toast-success");
    }

    toastMessage.textContent = message;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.remove("opacity-0"), 10); // Allow display property to apply before transition

    setTimeout(() => {
      toast.classList.add("opacity-0");
      // Wait for transition to finish before hiding
      setTimeout(() => toast.classList.add("hidden"), 300);
    }, 5000); // Show for 5 seconds
  };

  const renderWalletModal = () => {
    if (!state.loggedInUser) return;

    const modal = document.getElementById("my-wallet-modal");
    const { firstName, lastName, mobile } = state.loggedInUser;

    // 1. Populate Virtual Card
    modal.querySelector(
      "#wallet-card-name"
    ).textContent = `${firstName} ${lastName}`;
    const virtualCard = modal.querySelector("#virtual-card");
    if (virtualCard) {
      virtualCard.addEventListener("click", () => {
        const walletName = "Youth Bank";
        const accountHolder = `${firstName || ""} ${lastName || ""}`.trim();
        const mobileNumber = mobile || "N/A";

        const detailsToCopy = `Wallet: ${walletName}\nAccount Holder: ${accountHolder}\nMobile Number: ${mobileNumber}`;

        navigator.clipboard.writeText(detailsToCopy).then(() => {
          showToast("Account details copied!");
        });
      });
    }
    // Basic formatting for the mobile number on the card
    modal.querySelector("#wallet-card-number").textContent = state.accountNumber
      ? state.accountNumber.replace(/(\d{3})(\d{4})(\d{4})/, "$1 $2 $3")
      : "--- ---- ----";

    // 2. Populate Detailed Balance
    modal.querySelector(
      "#wallet-total-in"
    ).textContent = `${CURRENCY_SYMBOL}${state.totalBalance}`;
    modal.querySelector(
      "#wallet-total-out"
    ).textContent = `${CURRENCY_SYMBOL}${(
      state.totalBalance - state.availableBalance
    ).toFixed(2)}`;
    modal.querySelector(
      "#wallet-current-balance"
    ).textContent = `${CURRENCY_SYMBOL}${state.availableBalance}`;

    // 3. Populate Statement History
    const accordionContainer = modal.querySelector("#statement-accordion");
    accordionContainer.innerHTML = ""; // Clear previous

    // Group transactions by month and year
    const transactionsByMonth = state.transactions.reduce((groups, tx) => {
      let date = new Date(tx.timestamp); // Assume current month for this format
      const monthYearKey = date.toLocaleString("default", {
        month: "long",
        year: "numeric",
      });

      if (!groups[monthYearKey]) {
        groups[monthYearKey] = [];
      }
      groups[monthYearKey].push(tx);
      return groups;
    }, {});

    // Build the HTML for the accordion
    for (const monthYear in transactionsByMonth) {
      const transactions = transactionsByMonth[monthYear];
      const monthDiv = document.createElement("div");
      monthDiv.className =
        "statement-month-item border rounded-lg overflow-hidden";

      const transactionsHTML = transactions
        .map((tx) => {
          const isPositive = tx.type_alias == "topup";
          const amountColor = isPositive ? "text-green-600" : "text-red-600";

          return `
                    <div class="grid grid-cols-3 gap-2 text-sm py-1">
                        <span>${formatISODateToLocal(tx.timestamp)}</span>
                        <span class="text-left truncate">${tx.reference}</span>
                        <span class="text-right font-medium ${amountColor}">${
            isPositive ? "+" : "-"
          }${CURRENCY_SYMBOL}${Number(tx.amount).toFixed(2)}</span>
                    </div>
                `;
        })
        .join("");

      monthDiv.innerHTML = `
                <div class="statement-toggle w-full text-left p-4 flex justify-between items-center font-semibold bg-gray-50 hover:bg-gray-100 cursor-pointer">
                    <div class="flex items-center space-x-3">
                        <span>${monthYear}</span>
                        <button data-month-year="${monthYear}" class="download-statement-btn p-1.5 text-gray-500 hover:text-[#8f6b5f] hover:bg-gray-200 rounded-full"><i data-lucide="download" class="w-4 h-4 pointer-events-none"></i></button>
                    </div>
                    <i data-lucide="chevron-down" class="w-5 h-5 transition-transform"></i>
                </div>
                <div class="statement-details hidden p-4 border-t">
                    <div class="grid grid-cols-3 gap-2 font-bold text-sm border-b pb-2 mb-2">
                        <span>Date</span>
                        <span class="text-left">Description</span>
                        <span class="text-right">Amount</span>
                    </div>
                    ${transactionsHTML}
                </div>
            `;
      accordionContainer.appendChild(monthDiv);
    }

    // Add event listeners for the new accordion toggles
    accordionContainer
      .querySelectorAll(".statement-toggle")
      .forEach((button) => {
        button.addEventListener("click", () => {
          // Prevent accordion from toggling if the download button is clicked
          if (event.target.closest(".download-statement-btn")) {
            return;
          }
          const details = button.nextElementSibling;
          const icon = button.querySelector("i[data-lucide='chevron-down']");
          details.classList.toggle("hidden");
          icon.classList.toggle("rotate-180");
        });
      });

    // Add event listeners for the new download buttons
    accordionContainer
      .querySelectorAll(".download-statement-btn")
      .forEach((button) => {
        button.addEventListener("click", (e) => {
          const monthYear = e.currentTarget.dataset.monthYear;
          const transactionsForMonth = transactionsByMonth[monthYear];
          const userInfo = {
            fullName: `${state.loggedInUser.firstName} ${state.loggedInUser.lastName}`,
            accountNumber: state.accountNumber,
          };
          generateStatementPDF(userInfo, { monthYear }, transactionsForMonth);
        });
      });

    lucide.createIcons();
  };

  /**
   * Generates and downloads a high-quality PDF statement using client-side libraries.
   *
   * @param {object} userInfo - An object containing the user's details.
   * @param {string} userInfo.fullName - The user's full name (e.g., "Lungelo Vilakati").
   * @param {string} userInfo.accountNumber - The user's account number (e.g., "+27761234567").
   * @param {object} statementInfo - An object containing details about the statement period.
   * @param {string} statementInfo.monthYear - The statement period (e.g., "June 2024").
   * @param {Array<object>} transactions - An array of transaction objects for the month.
   * @param {string} transactions[].timestamp - The ISO date of the transaction.
   * @param {string} transactions[].reference - A description of the transaction.
   * @param {number} transactions[].amount - The transaction amount (positive for deposits, negative for withdrawals).
   */
  const generateStatementPDF = async (
    userInfo,
    statementInfo,
    transactions
  ) => { 
    showToast(`Generating statement for ${statementInfo.monthYear}...`);

    try {
      const response = await fetch("/api/generate-statement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userInfo,
          statementInfo,
          transactions,
          closingBalance: state.availableBalance, // Send current balance to backend
          companyInfo: {
            logoUrl: "https://res.cloudinary.com/dgffufsnv/image/upload/v1763578822/youthbank_gfa2ch.png",
            companyEmail: "support@tyba.africa",
            companyWebsite: "www.tyba.africa",
            companyName: "Youth Bank",
          }
        }),
      });

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = `Statement-${statementInfo.monthYear.replace(" ", "-")}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

    } catch (error) {
      console.error("Failed to generate PDF:", error);
      showToast("Sorry, there was an error generating your statement.", true);
    }
  };

  /**
   * Converts an ISO datetime string to "DD Short month, year" format in the local timezone.
   * @param {string} isoDateString - The input ISO date string (e.g., "2025-11-12T14:25:51.492Z").
   * @returns {string} The formatted date string (e.g., "12 Nov, 2025").
   */
  function formatISODateToLocal(isoDateString) {
    const dateObject = new Date(isoDateString);

    // Define the formatting options
    const options = {
      day: "numeric", // DD (e.g., 12)
      month: "short", // Short month (e.g., Nov)
      year: "numeric", // Year (e.g., 2025)
    };

    // Use Intl.DateTimeFormat to format the date based on the user's locale settings
    // Passing 'undefined' uses the browser's default locale.
    const formatter = new Intl.DateTimeFormat(undefined, options);

    return formatter.format(dateObject);
  }

  /**
   * Handles generating a QR code for a money request.
   * @param {number} amount - The amount to request.
   */
  const handleRequestQrCode = (amount) => {
    const modal = elements.requestQrCodeModal;
    const qrCodeContainer = modal.querySelector("#request-qr-code-container");
    const amountDisplay = modal.querySelector("#request-qr-amount");

    // 1. Set the amount in the modal
    amountDisplay.textContent = `Requesting: ${CURRENCY_SYMBOL}${amount.toFixed(
      2
    )}`;

    // 2. Create QR code data
    const requestData = {
      requestTo: state.loggedInUser.email, // Or mobile
      amount: amount,
      currency: CURRENCY_SYMBOL,
      timestamp: Date.now(),
    };
    const qrString = JSON.stringify(requestData);

    // 3. Generate and display QR code
    try {
      const typeNumber = 4;
      const errorCorrectionLevel = "L";
      const qr = qrcode(typeNumber, errorCorrectionLevel);
      qr.addData(qrString);
      qr.make();
      const imgTag = qr.createImgTag(6, 8);
      qrCodeContainer.innerHTML = imgTag;
      const qrImg = qrCodeContainer.querySelector("img");
      if (qrImg) {
        qrImg.style.width = "100%";
        qrImg.style.height = "auto";
      }
    } catch (e) {
      console.error("QR Code generation failed", e);
      qrCodeContainer.innerHTML =
        '<p class="text-red-500">Could not generate QR code.</p>';
    }

    // 4. Open the modal
    closeModal(elements.requestModal);
    openModal(modal);
  };

  /**
   * Populates the fields in the "My Profile" modal with the logged-in user's data.
   */
  const populateProfileModal = () => {
    if (!state.loggedInUser) return;

    const { firstName, lastName, email, msisdn, depositReference } =
      state.loggedInUser;

    document.getElementById("profile-first-name").value = firstName;
    document.getElementById("profile-last-name").value = lastName;
    document.getElementById("profile-email").value = email;
    document.getElementById("profile-mobile").value = msisdn;
    document.getElementById("depositReference").value = depositReference;
  };

  /**
   * Stops the camera stream if it's active.
   */
  const stopCamera = () => {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach((track) => track.stop());
      state.cameraStream = null;
    }
  };

  /**
   * Processes the payment after a QR code is scanned.
   * @param {number} amount - The payment amount.
   */
  const processQrPayment = (amount) => {
    const modal = elements.qrScannerModal;
    const progressContainer = modal.querySelector("#qr-progress-container");
    const progressBar = modal.querySelector("#qr-progress-bar");
    const successMessage = modal.querySelector("#qr-success-message");

    progressContainer.classList.remove("hidden");

    // --- Simulate progress ---
    let progress = 0;
    const interval = setInterval(() => {
      progress += 25; // 4-second duration
      progressBar.style.width = `${progress}%`;

      if (progress >= 100) {
        clearInterval(interval);

        // Update UI on completion
        progressContainer.classList.add("hidden");
        successMessage.classList.remove("hidden");

        // Update state
        const newTransaction = {
          id: state.transactions.length + 1,
          type: "charge",
          description: "Payment - QR Scan",
          date: new Date().toLocaleString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "numeric",
            hour12: true,
          }),
          amount: -amount,
        };
        state.transactions.unshift(newTransaction);
        const newTotalBalance = state.transactions.reduce(
          (sum, t) => sum + t.amount,
          0
        );
        elements.userBalanceDisplay.textContent = `${CURRENCY_SYMBOL}${newTotalBalance.toFixed(
          2
        )}`;

        // Re-render lists
        renderTransactionList();
        renderPagination();
      }
    }, 1000);
  };

  /**
   * Handles the QR Code scanning flow.
   * @param {number} amount - The amount to pay.
   */
  const handleQrScan = async (amount) => {
    const modal = elements.qrScannerModal;
    const videoContainer = modal.querySelector("#qr-video-container");
    const videoEl = modal.querySelector("#qr-video");

    // Reset modal state before opening
    modal.querySelector("#qr-progress-container").classList.add("hidden");
    modal.querySelector("#qr-success-message").classList.add("hidden");
    videoContainer.classList.remove("hidden");
    openModal(modal);

    try {
      state.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      videoEl.srcObject = state.cameraStream;
      videoEl.play();

      // In a real app, you'd use a library like jsQR here. We'll simulate a scan.
      setTimeout(() => {
        stopCamera();
        videoContainer.classList.add("hidden");
        processQrPayment(amount);
      }, 3000); // Simulate a 3-second scan
    } catch (err) {
      console.error("Error accessing camera: ", err);
      alert(
        "Could not access the camera. Please check permissions and try again."
      );
      closeModal(modal);
    }
  };

  const renderRecipientsList = () => {
    const recipientsList = document.getElementById("recipients-list");
    if (!recipientsList || !state.loggedInUser) return;

    recipientsList.innerHTML = ""; // Clear existing list

    if (state.loggedInUser.recipients.length < 1) {
      recipientsList.innerHTML = `<p class="text-gray-500 text-center">No recipients saved yet.</p>`;
      return;
    }

    state.loggedInUser.recipients.forEach((recipient, index) => {
      const item = document.createElement("div");
      item.className =
        "flex items-center justify-between p-3 bg-white rounded-lg border";
      item.innerHTML = `
                <div>
                    <p class="font-semibold text-gray-800">${recipient.name}</p>
                    <p class="text-sm text-gray-600">${recipient.mobile}</p>
                </div>
                <button data-index="${index}" class="delete-recipient-btn p-2 text-red-500 hover:bg-red-100 rounded-full">
                    <i data-lucide="trash-2" class="w-5 h-5"></i>
                </button>
            `;
      recipientsList.appendChild(item);
    });

    lucide.createIcons();
  };

  const renderSelectRecipientList = (targetInputId) => {
    const listContainer = document.getElementById("select-recipient-list");
    if (!listContainer || !state.loggedInUser) return;

    listContainer.innerHTML = ""; // Clear list

    if (state.loggedInUser.recipients.length === 0) {
      listContainer.innerHTML = `<p class="text-gray-500 text-center">No recipients saved. You can add them in the 'Recipients' section.</p>`;
      return;
    }

    state.loggedInUser.recipients.forEach((recipient) => {
      const button = document.createElement("button");
      button.className =
        "w-full text-left p-3 hover:bg-gray-100 rounded-lg border";
      button.innerHTML = `
                <p class="font-semibold text-gray-800">${recipient.name}</p>
                <p class="text-sm text-gray-600">${recipient.mobile}</p>
            `;
      button.addEventListener("click", () => {
        const targetInput = document.getElementById(targetInputId);
        if (targetInput) {
          targetInput.value = recipient.mobile;
        }
        closeModal(elements.selectRecipientModal);
      });
      listContainer.appendChild(button);
    });
  };

  const handleDeleteRecipient = (index) => {
    if (!state.loggedInUser) return;

    state.loggedInUser.recipients.splice(index, 1);
    renderRecipientsList();
    showToast("Recipient deleted.");

    // Also update server-side data here
  };

  /**
   * Handles the Tap to Pay flow.
   * @param {number} amount - The amount to pay.
   */
  const handleTapToPay = (amount) => {
    const modal = elements.tapToPayModal;
    const initialView = modal.querySelector("#tap-initial-view");
    const successView = modal.querySelector("#tap-success-view");

    // 1. Reset modal to initial state
    initialView.classList.remove("hidden");
    successView.classList.add("hidden");
    openModal(modal);

    // 2. Simulate NFC tap after a short delay
    setTimeout(() => {
      // 3. Show success view
      initialView.classList.add("hidden");
      successView.classList.remove("hidden");

      // 4. Process the transaction in the background
      const newTransaction = {
        id: state.transactions.length + 1,
        type: "charge",
        description: "Payment - Tap to Pay",
        date: new Date().toLocaleString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "numeric",
          hour12: true,
        }),
        amount: -amount,
      };
      state.transactions.unshift(newTransaction);
      const newTotalBalance = state.transactions.reduce(
        (sum, t) => sum + t.amount,
        0
      );
      elements.userBalanceDisplay.textContent = `${CURRENCY_SYMBOL}${newTotalBalance.toFixed(
        2
      )}`;
      renderTransactionList();
      renderPagination();

      // 5. Close the modal after success is shown
      setTimeout(() => {
        closeModal(modal);
      }, 1500); // Show success for 1.5 seconds
    }, 5000); // Simulate 5 seconds to tap
  };

  /**
   * Processes the payment after a generated QR code is "scanned" (clicked).
   * @param {number} amount - The payment amount.
   */
  const processGeneratedQrPayment = (amount) => {
    const modal = elements.generateQrModal;
    const paymentStatusEl = modal.querySelector("#qr-payment-status");
    const qrCodeContainer = modal.querySelector("#qr-code-container");

    // Disable further clicks and hide the instruction text
    qrCodeContainer.style.pointerEvents = "none";
    const instruction = qrCodeContainer.querySelector("p");
    if (instruction) instruction.classList.add("hidden");

    // Show processing status
    paymentStatusEl.textContent = "Initiating transaction...";
    paymentStatusEl.classList.remove("hidden");
    paymentStatusEl.classList.add("bg-yellow-100", "text-yellow-800");

    // Simulate processing time
    setTimeout(() => {
      // Update state
      const newTransaction = {
        id: state.transactions.length + 1,
        type: "charge",
        description: "Payment - Generated QR",
        date: new Date().toLocaleString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "numeric",
          hour12: true,
        }),
        amount: -amount,
      };
      state.transactions.unshift(newTransaction);
      const newTotalBalance = state.transactions.reduce(
        (sum, t) => sum + t.amount,
        0
      );
      elements.userBalanceDisplay.textContent = `${CURRENCY_SYMBOL}${newTotalBalance.toFixed(
        2
      )}`;
      renderTransactionList();
      renderPagination();

      // Show success message
      paymentStatusEl.textContent = "Payment Successful!";
      paymentStatusEl.classList.replace("bg-yellow-100", "bg-green-100");
      paymentStatusEl.classList.replace("text-yellow-800", "text-green-800");

      // Close modal after a delay
      setTimeout(() => closeModal(modal), 2000);
    }, 2000);
  };

  /**
   * Handles generating a QR code for payment.
   * @param {number} amount - The amount to pay.
   */
  const handleGenerateQr = (amount) => {
    const modal = elements.generateQrModal;
    const qrCodeContainer = modal.querySelector("#qr-code-container");
    const paymentStatusEl = modal.querySelector("#qr-payment-status");

    // 1. Reset modal state
    paymentStatusEl.classList.add("hidden");
    paymentStatusEl.textContent = "";
    paymentStatusEl.className = "text-center p-4 rounded-lg hidden"; // Reset classes
    qrCodeContainer.style.pointerEvents = "auto"; // Re-enable clicks for next time

    // 2. Create QR code data
    const paymentData = {
      userId: state.loggedInUser.email, // Or a more secure ID
      amount: amount,
      currency: CURRENCY_SYMBOL,
      timestamp: Date.now(),
    };
    const qrString = JSON.stringify(paymentData);

    // 3. Generate and display QR code
    try {
      const typeNumber = 4;
      const errorCorrectionLevel = "L";
      const qr = qrcode(typeNumber, errorCorrectionLevel);
      qr.addData(qrString);
      qr.make();
      const imgTag = qr.createImgTag(6, 8); // (cellSize, margin)
      qrCodeContainer.innerHTML = `${imgTag}<p class="text-xs text-gray-500 mt-2 cursor-pointer">Click QR code to simulate scan</p>`;
      const qrImg = qrCodeContainer.querySelector("img");
      if (qrImg) {
        qrImg.style.width = "100%";
        qrImg.style.height = "auto";
        qrImg.classList.add("cursor-pointer");
      }
    } catch (e) {
      console.error("QR Code generation failed", e);
      qrCodeContainer.innerHTML =
        '<p class="text-red-500">Could not generate QR code.</p>';
    }

    // 4. Add event listener for the "scan"
    qrCodeContainer.addEventListener(
      "click",
      () => {
        processGeneratedQrPayment(amount);
      },
      { once: true }
    ); // Use { once: true } to prevent multiple clicks

    // 5. Open the modal
    openModal(modal);
  };
  /**
   * Handles the Instant EFT flow.
   * @param {number} amount - The amount to top up.
   */
  const handleInstantEft = (amount) => {
    state.depositAmount = amount;

    const modal = elements.instantEftModal;
    if (!modal || !state.loggedInUser) return;

    // --- Get and reset modal elements ---
    const depositDetailsContainer = modal.querySelector("#eft-deposit-details");
    const confirmButton = modal.querySelector("#eft-confirm-button");
    const progressContainer = modal.querySelector("#eft-progress-container");
    const progressBar = modal.querySelector("#eft-progress-bar");
    const successMessage = modal.querySelector("#eft-success-message");
    const doneButton = modal.querySelector("#eft-done-button");

    confirmButton.classList.remove("hidden");
    progressContainer.classList.add("hidden");
    successMessage.classList.add("hidden");
    progressBar.style.width = "0%";
    doneButton.textContent = "Close";
    doneButton.disabled = false;

    // --- Populate deposit details ---
    depositDetailsContainer.innerHTML = `
            <p class="font-medium"><strong>Account Holder:</strong> Ubuntu Babantu Investments</p>
            <p class="font-medium"><strong>Bank:</strong> First National Bank</p>
            <p class="font-medium"><strong>Account Number:</strong> 1234567890</p>
            <div class="flex items-center space-x-2">
                <p class="font-medium flex-1"><strong>Reference:</strong> <span class="break-all">${state.loggedInUser.depositReference}</span></p>
                <button id="eft-copy-button" class="px-3 py-1 text-sm bg-[#8f6b5f] text-white font-bold rounded-lg hover:bg-[#7a5a4f]">Copy</button>
            </div>
        `;

    modal.querySelector("#eft-copy-button").addEventListener("click", (e) => {
      const button = e.currentTarget;
      navigator.clipboard
        .writeText(state.loggedInUser.depositReference)
        .then(() => {
          button.textContent = "Copied!";
          setTimeout(() => {
            button.textContent = "Copy";
          }, 2000);
        });
    });

    openModal(modal);

    // --- Handle confirm button click to start progress ---
    confirmButton.addEventListener(
      "click",
      async () => {
        confirmButton.classList.add("hidden");
        progressContainer.classList.remove("hidden");

        var payload = {
          msisdn: state.msisdn,
          amount: state.depositAmount,
          type: "instant_eft",
        };

        const topUpResponse = await topupWallet(payload);

        if (topUpResponse?.error) {
          showToast(`Failed to top up. ${topUpResponse.error}`, true);
          confirmButton.classList.remove("hidden");
          progressContainer.classList.add("hidden");
        } else {
          const snsi = extractTransactionReference(topUpResponse);
          updateTopupIframe(topUpResponse);
          await watchTopup(snsi);

          doneButton.disabled = true;
          let progress = 0;
          const interval = setInterval(async () => {
            progress += 25;
            progressBar.style.width = `${progress}%`;

            if (progress >= 100) {
              clearInterval(interval);
              progressContainer.classList.add("hidden");
              closeModal(modal);
              processTopupTransaction(snsi);
            }
          }, 1000);
        }
      },
      { once: true }
    );
  };
  /**
   * Sets up all the initial event listeners for the application.
   */
  const setupEventListeners = async () => {
    // Login form submission
    elements.loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const identifier = elements.identifierInput.value;
      const password = elements.passwordInput.value;
      if (identifier && password) {
        handleLogin(identifier, password);
      }
    });

    // Logout button
    elements.logoutButton.addEventListener("click", handleLogout);

    // Password visibility toggle
    elements.togglePasswordButton.addEventListener("click", () => {
      const isPassword = elements.passwordInput.type === "password";
      elements.passwordInput.type = isPassword ? "text" : "password";
      elements.togglePasswordButton.innerHTML = `<i data-lucide="${
        isPassword ? "eye-off" : "eye"
      }" class="h-5 w-5"></i>`;
      lucide.createIcons();
    });

    // Sign Up Modal Password visibility toggle
    const signupPasswordInput = document.getElementById("signup-password");
    const toggleSignupPasswordButton = document.getElementById(
      "toggle-signup-password"
    );
    if (toggleSignupPasswordButton && signupPasswordInput) {
      toggleSignupPasswordButton.addEventListener("click", () => {
        const isPassword = signupPasswordInput.type === "password";
        signupPasswordInput.type = isPassword ? "text" : "password";
        toggleSignupPasswordButton.innerHTML = `<i data-lucide="${
          isPassword ? "eye-off" : "eye"
        }" class="h-5 w-5"></i>`;
        lucide.createIcons();
      });
    }

    // Sign Up Modal Confirm Password visibility toggle
    const signupConfirmPasswordInput = document.getElementById(
      "signup-confirm-password"
    );
    const toggleSignupConfirmPasswordButton = document.getElementById(
      "toggle-signup-confirm-password"
    );
    if (toggleSignupConfirmPasswordButton && signupConfirmPasswordInput) {
      toggleSignupConfirmPasswordButton.addEventListener("click", () => {
        const isPassword = signupConfirmPasswordInput.type === "password";
        signupConfirmPasswordInput.type = isPassword ? "text" : "password";
        toggleSignupConfirmPasswordButton.innerHTML = `<i data-lucide="${
          isPassword ? "eye-off" : "eye"
        }" class="h-5 w-5"></i>`;
        lucide.createIcons();
      });
    }

    // Modal open/close listeners
    elements.openProfileModalButton.addEventListener("click", () => {
      populateProfileModal();
      openModal(elements.profileModal);
    });

    if (elements.openSignupModalLink) {
      elements.openSignupModalLink.addEventListener("click", (e) => {
        e.preventDefault();
        openModal(elements.signupModal);
      });
    }

    if (elements.openForgotPasswordModalLink) {
      elements.openForgotPasswordModalLink.addEventListener("click", (e) => {
        e.preventDefault();
        openModal(elements.forgotPasswordModal);
      });
    }

    document.querySelectorAll(".modal-overlay").forEach((modal) => {
      // Close on overlay click
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          closeModal(modal);
        }
      });
      // Close on 'X' button click
      modal.querySelectorAll(".modal-close").forEach((button) => {
        button.addEventListener("click", () => closeModal(modal));
      });
    });

    // Copy button in profile modal
    elements.copyButton.addEventListener("click", () => {
      const refInput = document.getElementById("depositReference");
      refInput.select();
      refInput.setSelectionRange(0, 99999); // For mobile devices
      navigator.clipboard.writeText(refInput.value).then(() => {
        elements.copyButton.textContent = "Copied!";
        setTimeout(() => {
          elements.copyButton.textContent = "Copy";
        }, 2000);
      });
    });

    // Sign Up form submission
    const signupForm = document.getElementById("signup-form");
    if (signupForm) {
      signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const firstName = document.getElementById("signup-first-name").value;
        const lastName = document.getElementById("signup-last-name").value;
        const email = document.getElementById("signup-email").value;
        const mobile = document.getElementById("signup-mobile").value;
        const password = document.getElementById("signup-password").value;
        const confirmPassword = document.getElementById(
          "signup-confirm-password"
        ).value;

        if (!firstName || !lastName || !email || !mobile || !password) {
          alert("Please fill in all fields.");
          return;
        }

        if (!validateMobileNumber(mobile)) {
          alert("Please enter a valid mobile number.");
          return;
        }

        if (password !== confirmPassword) {
          alert("Passwords do not match.");
          return;
        }

        // Signup via api
        const res = await fetch("/user/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: firstName,
            lastName: lastName,
            email: email,
            password: password,
            mobileNumber: validateMobileNumber(mobile),
          }),
        });

        const registerRes = await res.json();

        if (registerRes?.error) {
          showSignupErrorModal("Could not signup", registerRes.error);
          return;
        } else {
          localStorage.clear();

          showSignupSuccessModal(
            "Successfully Registered",
            "You may proceed to login."
          );

          closeModal(elements.signupModal);
          signupForm.reset();
        }
      });
    }

    // Create Bank Account form submission
    const createBankAccountForm = document.getElementById(
      "create-bank-account-form"
    );
    if (createBankAccountForm) {
      createBankAccountForm.addEventListener("submit", (e) => {
        e.preventDefault();
        // Gather all KYC data from the form
        const kycData = {
          fullName: document.getElementById("kyc-full-name").value,
          dob: document.getElementById("kyc-dob").value,
          nationality: document.getElementById("kyc-nationality").value,
          gender: document.getElementById("kyc-gender").value,
          maritalStatus: document.getElementById("kyc-marital-status").value,
          idType: document.getElementById("kyc-id-type").value,
          idNumber: document.getElementById("kyc-id-number").value,
          idIssueDate: document.getElementById("kyc-id-issue-date").value,
          idExpiryDate: document.getElementById("kyc-id-expiry-date").value,
          address: document.getElementById("kyc-address").value,
          email: document.getElementById("kyc-email").value,
          mobile: document.getElementById("kyc-mobile").value,
          occupation: document.getElementById("kyc-occupation").value,
          employer: document.getElementById("kyc-employer").value,
          incomeSource: document.getElementById("kyc-income-source").value,
          tin: document.getElementById("kyc-tin").value,
          taxResidency: document.getElementById("kyc-tax-residency").value,
          consent: document.getElementById("kyc-consent").checked,
        };
        handleCreateBankAccount(kycData);
      });
    }

    const populateKycForm = () => {
      if (!state.loggedInUser) return;
      const { firstName, lastName, email, mobile } = state.loggedInUser;
      const fullName = `${firstName} ${lastName || ""}`.trim();

      const kycFullNameInput = document.getElementById("kyc-full-name");
      const kycEmailInput = document.getElementById("kyc-email");
      const kycMobileInput = document.getElementById("kyc-mobile");

      if (kycFullNameInput) kycFullNameInput.value = fullName;
      if (kycEmailInput) kycEmailInput.value = email;
      if (kycMobileInput) kycMobileInput.value = state.msisdn;
    };

    // Create Bank Account prompt button
    const promptCreateAccountBtn = document.getElementById(
      "prompt-create-account-btn"
    );
    if (promptCreateAccountBtn) {
      promptCreateAccountBtn.addEventListener("click", () => {
        populateKycForm();
        openModal(elements.createBankAccountModal);
      });
    }

    // Forgot Password form submission
    const forgotPasswordForm = document.getElementById("forgot-password-form");
    if (forgotPasswordForm) {
      forgotPasswordForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const identifier = document.getElementById(
          "forgot-password-identifier"
        ).value;
        if (!identifier) {
          alert("Please enter your email or mobile number.");
          return;
        }

        if (user) {
          alert(`Your password is: ********\n`);
          closeModal(elements.forgotPasswordModal);
          forgotPasswordForm.reset();
        } else {
          alert("No account found with that identifier.");
        }
      });
    }

    // Wallet Modal open listener
    elements.openWalletModalButton.addEventListener("click", () => {
      renderWalletModal();
      openModal(document.getElementById("my-wallet-modal"));
    });

    // Add recipient form submission
    const saveRecipientForm = document.getElementById("save-recipient-form");
    if (saveRecipientForm) {
      //Notification number
      const notificationNumberElement = document.getElementById(
        "recipient-notification-msisdn"
      );
      const notificationNumberError = document.getElementById(
        "recipient-notification-msisdn-error-message"
      );

      notificationNumberElement.addEventListener("blur", () => {
        validateMobileNumberOnBlur(
          notificationNumberElement,
          notificationNumberError
        );
      });

      saveRecipientForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (notificationNumberError.classList.contains("hidden")) {
          const recipientName = document.getElementById("recipient-name").value;

          const branchCode = document.getElementById(
            "recipient-branch-code"
          ).value;

          const bank = state.banks.find(
            (bank) => bank.branch_code === branchCode
          );
          const bankName = bank.name;
          const bankClass = bank.class;
          const accountName = document.getElementById(
            "recipient-account-name"
          ).value;
          const accountNumber = document.getElementById(
            "recipient-account-number"
          ).value;
          const accountType = document.getElementById(
            "recipient-account-type"
          ).value;
          const country = document.getElementById("recipient-country").value;

          const ownReference = document.getElementById(
            "recipient-source-reference"
          ).value;
          const targetReference = document.getElementById(
            "recipient-destination-reference"
          ).value;

          const notificationNumber = validateMobileNumber(
            document.getElementById("recipient-notification-msisdn").value
          );

          const payload = {
            snsi: state.loggedInUser.snsi,
            bankClass: bankClass,
            accountType: accountType,
            accountName: accountName,
            accountNumber: accountNumber,
            branchCode: branchCode,
            bankName: bankName,
            country: country,
            ownRef: ownReference,
            targetRef: targetReference,
            recipientName: recipientName,
            notificationNumber: notificationNumber,
          };

          const recipientRes = await fetch("/recipient/add", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${state.networkToken}`,
            },
            body: JSON.stringify({ payload: payload }),
          });

          const recipientResponse = await recipientRes.json();

          if (recipientResponse?.error) {
            showToast(recipientResponse.error, true);
          } else {
            showToast("Successfully added recipient.");
            await getRecipients();
            closeModal(elements.recipientsModal);
            saveRecipientForm.reset();

            if (state.reloadEftModal) {
              state.reloadEftModal = false;

              const noRecipientsMsg = document.getElementById(
                "eft-no-recipients-message"
              );
              noRecipientsMsg.classList.add("hidden");

              openModal(elements.eftPaymentModal);
            }
          }
        } else {
          showToast("Mobile number is invalid.");
        }
      });
    }

    // Send Money form submission
    const sendMoneyForm = document.getElementById("send-money-form");
    if (sendMoneyForm) {
      sendMoneyForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const recipientMobileInput = document.getElementById(
          "send-recipient-mobile"
        );
        const amountInput = document.getElementById("send-amount");
        const amount = parseFloat(amountInput.value);
        const sendModal = document.getElementById("send-modal");
        const formView = sendModal.querySelector("#send-form-view");
        const successView = sendModal.querySelector("#send-success-view");

        if (!recipientMobileInput.value || !amount || amount <= 0) {
          alert("Please enter a valid recipient mobile number and amount.");
          return;
        }

        const totalBalance = transactionData.reduce(
          (sum, t) => sum + t.amount,
          0
        );
        if (amount > totalBalance) {
          alert("Insufficient funds.");
          return;
        }

        // Process transaction
        const newTransaction = {
          id: transactionData.length + 1,
          type: "charge",
          description: `Sent to ${recipientMobileInput.value}`,
          date: new Date().toLocaleString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "numeric",
            hour12: true,
          }),
          amount: -amount,
        };
        transactionData.unshift(newTransaction);
        const newTotalBalance = transactionData.reduce(
          (sum, t) => sum + t.amount,
          0
        );
        elements.userBalanceDisplay.textContent = `${CURRENCY_SYMBOL}${newTotalBalance.toFixed(
          2
        )}`;

        // Re-render lists
        renderTransactionList();
        renderPagination();

        // Show success message
        formView.classList.add("hidden");
        successView.classList.remove("hidden");
      });
    }

    // ATM Phone Number form submission
    const atmPhoneForm = document.getElementById("atm-phone-form");
    if (atmPhoneForm) {
      atmPhoneForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        // const phoneNumberInput = document.getElementById("atm-phone-number");
        // const phoneNumber = phoneNumberInput.value;

        // if (!phoneNumber) {
        //   alert("Please enter a valid phone number.");
        //   return;
        // }
        if (state.cashOutAmount % 20 !== 0) {
          showToast("Amount must be in denominations of R20", true);
          return;
        }

        // Close phone modal and show loading modal
        closeModal(elements.atmPhoneModal);
        openModal(elements.atmLoadingModal);

        //API INTEGRATION TO CASHOUT
        var cashout = {
          msisdn: state.msisdn,
          amount: state.cashOutAmount,
          type: "atm",
          reference: state.loggedInUser.depositReference,
        };

        const cashoutRes = await fetch("/wallet/cashout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${state.ssoToken}`,
          },
          body: JSON.stringify({ payload: cashout }),
        });

        const cashoutResponse = await cashoutRes.json();

        if (cashoutResponse?.error) {
          closeModal(elements.atmLoadingModal);
          showToast(`Failed to cash out. ${cashoutResponse.error}.`, true);
        } else {
          setTimeout(async () => {
            // Process the transaction

            // Re-render lists and reset state/form
            await getWallet();
            renderTransactionList();
            renderPagination();
            state.cashOutAmount = 0;

            // Populate the ATM instructions modal with generated data
            // populateAtmInstructions(phoneNumber);
            // phoneNumberInput.value = ""; // Reset form after getting value

            // Close loading modal and open the final instructions modal
            closeModal(elements.atmLoadingModal);
            // openModal(elements.atmInstructionsModal);
            showToast(
              "An SMS is sent to your mobile number with instructions."
            );
          }, 5000);
        }
      });
    }

    // Request Modal Logic
    const requestModal = document.getElementById("request-modal");
    if (requestModal) {
      const requestAmountInput = requestModal.querySelector("#request-amount");

      // "Request from Mobile" button
      requestModal
        .querySelector("#request-from-mobile-btn")
        .addEventListener("click", () => {
          const amount = parseFloat(requestAmountInput.value);
          if (!amount || amount <= 0) {
            alert("Please enter a valid amount to request.");
            return;
          }
          state.requestAmount = amount; // Store amount
          closeModal(requestModal);
          openModal(elements.requestFromMobileModal);
        });

      // "Request via QR" button
      requestModal
        .querySelector("#request-via-qr-btn")
        .addEventListener("click", () => {
          const amount = parseFloat(requestAmountInput.value);
          if (!amount || amount <= 0) {
            alert("Please enter a valid amount to request.");
            return;
          }
          handleRequestQrCode(amount);
        });
    }

    // Form submission for requesting from mobile
    const requestFromMobileForm = document.getElementById(
      "request-from-mobile-form"
    );
    if (requestFromMobileForm) {
      requestFromMobileForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const recipientMobileInput = document.getElementById(
          "request-recipient-mobile"
        );
        if (!recipientMobileInput.value) {
          alert("Please enter a valid mobile number.");
          return;
        }

        alert(
          `Request for ${CURRENCY_SYMBOL}${state.requestAmount.toFixed(
            2
          )} sent to ${recipientMobileInput.value}.`
        );

        // Reset and close modals
        state.requestAmount = 0;
        requestFromMobileForm.reset();
        document.getElementById("request-amount").value = "";
        closeModal(elements.requestFromMobileModal);
      });
    }

    //
    // ATM Phone Number form submission is now replaced by atm-cash-out-form submission
    //

    // --- Profile Modal Edit/Save Logic ---
    const profileEditButton = document.getElementById("profile-edit-button");
    const profileSaveButton = document.getElementById("profile-save-button");
    const profileCancelButton = document.getElementById(
      "profile-cancel-button"
    );
    const profileCloseButton = document.getElementById("profile-close-button");
    const profileInputs = document.querySelectorAll(".profile-input");
    const profileApprovalMessage = document.getElementById(
      "profile-approval-message"
    );

    const setProfileEditMode = (isEditing) => {
      profileInputs.forEach((input) => {
        input.readOnly = !isEditing;
        input.classList.toggle("bg-gray-100", !isEditing);
        input.classList.toggle("bg-white", isEditing);
        input.classList.toggle("focus:ring-2", isEditing);
      });

      profileEditButton.classList.toggle("hidden", isEditing);
      profileCloseButton.classList.toggle("hidden", isEditing);

      profileSaveButton.classList.toggle("hidden", !isEditing);
      profileCancelButton.classList.toggle("hidden", !isEditing);

      profileApprovalMessage.classList.add("hidden");
    };

    const resetProfileModal = () => {
      setProfileEditMode(false);
      populateProfileModal(); // Repopulate with original data from state
      profileCloseButton.classList.remove("hidden");
      profileCloseButton.textContent = "Close";
      profileEditButton.classList.remove("hidden");
    };

    profileEditButton.addEventListener("click", () => {
      setProfileEditMode(true);
    });

    profileCancelButton.addEventListener("click", () => {
      resetProfileModal();
    });

    profileSaveButton.addEventListener("click", () => {
      // Set back to read-only mode with the new (unsaved) values
      setProfileEditMode(false);

      // Show the approval message and adjust buttons
      profileApprovalMessage.classList.remove("hidden");
      profileCloseButton.classList.remove("hidden");
      profileCloseButton.textContent = "Done";
    });

    // Card button in top-up modal
    const topUpCardButton = document.getElementById("top-up-card-button");
    if (topUpCardButton) {
      const amountInput = elements.topUpModal.querySelector(
        ".modal-amount-input"
      );

      const chargeElement = document.getElementById(
        "modal-amount-input-computation"
      );

      amountInput.addEventListener("blur", () => {
        getAmountFee(
          amountInput,
          state.availableBalance,
          chargeComponents.cardTopup,
          chargeElement,
          false
        );
      });

      topUpCardButton.addEventListener("click", () => {
        if (chargeElement.classList.contains("amount-computation-error")) {
          showToast(chargeElement.textContent, true);
          return;
        } else {
          const amount = parseFloat(amountInput.value);
          if (!amount || amount <= 0) {
            showToast("Please enter a valid amount to top up.", true);
            return;
          }

          state.depositAmount = amount;
          closeModal(elements.topUpModal);
          resetAmountComputationFee(chargeElement);
          openModal(elements.cardOptionsModal);
        }
      });
    }

    // Instant EFT button in top-up modal
    const topUpEftButton = document.getElementById("top-up-eft-button");
    if (topUpEftButton) {
      const amountInput = elements.topUpModal.querySelector(
        ".modal-amount-input"
      );

      const chargeElement = elements.topUpModal.querySelector(
        "#modal-amount-input-computation"
      );

      amountInput.addEventListener("blur", () => {
        getAmountFee(
          amountInput,
          state.availableBalance,
          chargeComponents.eftTopUp,
          chargeElement,
          false
        );
      });

      topUpEftButton.addEventListener("click", () => {
        if (chargeElement.classList.contains("amount-computation-error")) {
          showToast(chargeElement.textContent, true);
        } else {
          const amount = parseFloat(amountInput.value);

          if (!amount || amount <= 0) {
            showToast("Please enter a valid amount to top up.", true);
            return;
          }
          closeModal(elements.topUpModal);
          resetAmountComputationFee(chargeElement);
          handleInstantEft(amount);
          amountInput.value = ""; // Clear amount from top-up modal
        }
      });
    }

    // --- New Cash Out Flow ---

    // Retail Cash Out Form Submission
    const retailCashOutForm = document.getElementById("retail-cash-out-form");
    if (retailCashOutForm) {
      const amountInput = document.getElementById("retail-cash-out-amount");
      const chargeElement = document.getElementById(
        "retail-cash-out-amount-computation"
      );

      amountInput.addEventListener("blur", () => {
        getAmountFee(
          amountInput,
          state.availableBalance,
          chargeComponents.retailCashout,
          chargeElement
        );
      });

      retailCashOutForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (chargeElement.classList.contains("amount-computation-error")) {
          showToast(chargeElement.textContent, true);
        } else {
          const referenceInput = document.getElementById(
            "retail-cash-out-reference"
          );
          const retailStore = document.getElementById(
            "retail-cash-out-store"
          ).value;

          const amount = parseFloat(amountInput.value);

          if (!amount || amount <= 0) {
            showToast("Please enter a valid amount.", true);
            return;
          } else if (amount > state.availableBalance) {
            showToast("Insufficient funds.", true);
            return;
          } else if (amount % 20 !== 0) {
            showToast("Amount must be in denominations of R20", true);
            return;
          } else if (amount > 4000) {
            showToast("Cashouts are limited to R4000 per transaction.", true);
            return;
          }

          var payload = {
            msisdn: state.msisdn,
            amount: amount,
            type: "retail",
            reference: referenceInput.value || "Retail Cash Out",
            store: retailStore,
          };

          await cashout(
            payload,
            elements.retailCashOutDetailsModal,
            retailCashOutForm,
            "Failed to cash out. Please try again later.",
            `Cash out successful! A voucher pin is sent to your number by SMS. Use at ${retailStore}: ${generateVoucherNumber()}, PIN: ${generatePIN()})`,
            chargeElement
          );
        }
      });
    }

    // ATM Cash Out Form Submission
    const atmCashOutForm = document.getElementById("atm-cash-out-form");
    if (atmCashOutForm) {
      const amountInput = document.getElementById("atm-cash-out-amount");
      const chargeElement = document.getElementById(
        "atm-cash-out-amount-computation"
      );

      amountInput.addEventListener("blur", () => {
        getAmountFee(
          amountInput,
          state.availableBalance,
          chargeComponents.atmCashout,
          chargeElement
        );
      });

      atmCashOutForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (chargeElement.classList.contains("amount-computation-error")) {
          showToast(chargeElement.textContent, true);
        } else {
          const referenceInput = document.getElementById(
            "atm-cash-out-reference"
          ).value;

          const amount = parseFloat(amountInput.value);
          if (!amount || amount <= 0) {
            showToast("Please enter a valid amount.", true);
            return;
          } else if (amount % 20 !== 0) {
            showToast("Amount must be in denominations of R20", true);
            return;
          } else if (amount > state.availableBalance) {
            showToast("Insufficient funds.", true);
            return;
          } else if (amount > 4000) {
            showToast("Cashouts are limited to R4000 per transaction.", true);
            return;
          }

          var payload = {
            msisdn: state.msisdn,
            amount: amount,
            type: "atm",
            reference: referenceInput.value || "ATM Cash Out",
          };

          await cashout(
            payload,
            elements.atmCashOutDetailsModal,
            atmCashOutForm,
            "Failed to cash out. Please try again later.",
            `Cash out successful! A voucher pin is sent to your number by SMS. Use at Nedbank ATM (Voucher: ${generateVoucherNumber()}, PIN: ${generatePIN()})`,
            chargeElement
          );
        }
      });
    }

    async function cashout(
      payload,
      modal,
      form,
      errorMessage,
      succesfulMessage,
      chargeElement
    ) {
      const cashoutRes = await fetch("/wallet/cashout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.ssoToken}`,
        },
        body: JSON.stringify({ payload: payload }),
      });

      const cashoutContent = await cashoutRes.json();

      if (cashoutContent?.error) {
        showToast(errorMessage, true);
      } else {
        await getWallet();

        showToast(succesfulMessage);

        renderTransactionList();
        renderPagination();
        closeModal(modal);
        form.reset();
        resetAmountComputationFee(chargeElement);
      }
    }

    // Pay Method buttons
    document.querySelectorAll(".pay-method-button").forEach((button) => {
      button.addEventListener("click", (e) => {
        const payModal = document.getElementById("pay-modal");
        // const amountInput = payModal.querySelector(".modal-amount-input");
        // const amount = parseFloat(amountInput.value);

        // if (!amount || amount <= 0) {
        //   alert("Please enter a valid amount to pay.");
        //   return;
        // }
        const method = e.currentTarget.querySelector("span").textContent.trim();
        // const totalBalance = transactionData.reduce(
        //   (sum, t) => sum + t.amount,
        //   0
        // );

        // if (amount > totalBalance) {
        //   alert("Insufficient funds.");
        //   return;
        // }

        if (method === "Scan QR") {
          handleQrScan(amount);
        } else if (method === "Generate QR") {
          handleGenerateQr(amount);
        } else if (method === "Tap to Pay") {
          handleTapToPay(amount);
        } else if (method === "EFT") {
          // New EFT Flow
          const eftAmountInput = document.getElementById("eft-payment-amount");
          // if (eftAmountInput) {
          //   eftAmountInput.value = amount;
          // }

          // Check for recipients and show message if none exist
          const noRecipientsMsg = document.getElementById(
            "eft-no-recipients-message"
          );
          if (state.recipients.length === 0) {
            noRecipientsMsg.classList.remove("hidden");
          } else {
            noRecipientsMsg.classList.add("hidden");
          }

          openModal(elements.eftPaymentModal);
        }
        closeModal(payModal); // Close pay modal for all methods
        // amountInput.value = ""; // Reset amount
      });
    });

    // Buy Service buttons
    document.querySelectorAll(".service-button").forEach((button) => {
      button.addEventListener("click", (e) => {
        const serviceName = e.currentTarget.dataset.service;
        const purchaseTitle = document.getElementById("purchase-service-name");

        purchaseTitle.textContent = `Buy ${serviceName}`;
        closeModal(document.getElementById("buy-modal"));
        openModal(elements.purchaseConfirmationModal);
      });
    });

    // Purchase Confirmation form
    const purchaseForm = document.getElementById("purchase-confirmation-form");
    if (purchaseForm) {
      purchaseForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const amountInput = document.getElementById("purchase-amount");
        const serviceName = document.getElementById(
          "purchase-service-name"
        ).textContent;

        if (!amountInput.value || parseFloat(amountInput.value) <= 0) {
          alert("Please enter a valid amount.");
          return;
        }

        alert(
          `Successfully purchased ${serviceName} for ${CURRENCY_SYMBOL}${amountInput.value}.`
        );
        closeModal(elements.purchaseConfirmationModal);
        purchaseForm.reset();
      });
    }

    // Card Type buttons in card options modal
    document.querySelectorAll(".card-type-button").forEach((button) => {
      button.addEventListener("click", async () => {
        const cardTopup = document.getElementById("card-topup");
        const progressContainer = cardTopup.querySelector(
          "#card-type-progress-container"
        );
        progressContainer.classList.remove("hidden");

        const progressBar = cardTopup.querySelector("#card-type-progress-bar");
        progressBar.style.width = "0%";

        const topUpResponse = await topupWallet({
          msisdn: state.msisdn,
          amount: state.depositAmount,
          type: "online_card",
        });

        if (topUpResponse?.error) {
          progressContainer.classList.add("hidden");
          showToast(
            `Could not initiate topup transaction. ${topUpResponse.error}`,
            true
          );
        } else {
          const snsi = extractTransactionReference(topUpResponse);
          updateTopupIframe(topUpResponse);
          await watchTopup(snsi);
          elements.topUpModal.querySelector(".modal-amount-input").value = "";
          state.depositAmount = 0;

          let progress = 0;
          const interval = setInterval(async () => {
            progress += 25;
            progressBar.style.width = `${progress}%`;

            if (progress >= 100) {
              clearInterval(interval);
              progressContainer.classList.add("hidden");
              closeModal(elements.topUpModal);
              closeModal(elements.cardOptionsModal);
              processTopupTransaction(snsi);
            }
          }, 1000);
        }
      });
    });

    // Request Payslip button in modal
    const requestPayslipButton = document.getElementById(
      "request-payslip-button"
    );
    if (requestPayslipButton) {
      requestPayslipButton.addEventListener("click", () => {
        const payslipDateInput = document.getElementById("payslip-date");
        const payslipModal = document.getElementById("request-payslip-modal");
        if (payslipDateInput.value) {
          // alert(
          //   `Payslip for ${payslipDateInput.value} has been requested. It will be sent to your email.`
          // );
          closeModal(payslipModal);
          payslipDateInput.value = ""; // Reset date
        } else {
          alert("Please select a date for the payslip.");
        }
      });
    }

    // Card Details form submission
    const cardDetailsForm = document.getElementById("card-details-form");
    if (cardDetailsForm) {
      cardDetailsForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        // const formFields =
        //   elements.cardDetailsModal.querySelector("#card-form-fields");
        // formFields.classList.add("hidden");

        // const progressContainer = elements.cardDetailsModal.querySelector(
        //   "#card-progress-container"
        // );
        // progressContainer.classList.remove("hidden");

        // const progressBar =
        //   elements.cardDetailsModal.querySelector("#card-progress-bar");
        //   progressBar.style.width = "0%";

        //   const successMessage = elements.cardDetailsModal.querySelector(
        //   "#card-success-message"
        // );
        // successMessage.classList.add("hidden");

        // var payload = {
        //   msisdn: state.msisdn,
        //   amount: state.depositAmount,
        //   type: "online_card",
        // };

        // const topUpResponse = await topupWallet(payload);

        // if (topUpResponse?.error) {
        //   showToast(`Failed to top up. ${topUpResponse.error}`, true);
        // } else {
        //   const snsi = extractTransactionReference(topUpResponse);
        //   updateTopupIframe(topUpResponse);

        //   let progress = 0;
        //   const interval = setInterval(async () => {
        //     progress += 25;
        //     progressBar.style.width = `${progress}%`;

        //     if (progress >= 100) {
        //       clearInterval(interval);
        //       progressContainer.classList.add("hidden");

        //       cardDetailsForm.reset();
        //       elements.topUpModal.querySelector(".modal-amount-input").value =
        //         "";
        //       state.depositAmount = 0;
        //       closeModal(elements.topUpModal);
        //       closeModal(elements.cardDetailsModal);
        //       setTimeout(() => formFields.classList.remove("hidden"), 500);
        //       processTopupTransaction(snsi);
        //     }
        //   }, 1000);
        // }
      });
    }
  };

  async function topupWallet(payload) {
    const topUpRes = await fetch("/wallet/topup", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${state.ssoToken}`,
      },
      body: JSON.stringify({ payload: payload }),
    });

    return await topUpRes.json();
  }

  async function watchTopup(snsi) {
    console.log("[watchTopup] Connecting to /events/topup-transaction");

    const url = `/events/topup-transaction/${encodeURIComponent(snsi)}`;
    const es = new EventSource(url);

    es.addEventListener("topup-transaction", async (ev) => {
      const data = JSON.parse(ev.data);
      console.log("[watchTopup] Received topup event");
      console.log(`[watchTopup] data ${JSON.stringify(data)}`);

      if (data.status === "authorization_success") {
        await getWallet();
        renderTransactionList();
        renderPagination();
        showToast("Succefully topped up your account.");
      } else {
        showToast(`Transaction is unsuccessful.`, true);
      }
      closeModal(elements.topUpIframeModal);
      es.close();
    });

    es.onerror = (err) => {
      console.error("[watchTopup] EventSource error", err);
      es.close();
    };

    return es;
  }

  function extractTransactionReference(htmlString) {
    const match = htmlString.match(/'TransactionReference'\s*:\s*'([^']+)'/);
    if (match) return match[1];

    const altMatch = htmlString.match(/transaction\/([^/]+)\/authorize/);
    if (altMatch) return altMatch[1];
    return "";
  }

  function updateTopupIframe(content) {
    const iframe = document.getElementById("topupIframe");
    iframe.srcdoc = content;
  }

  function processTopupTransaction() {
    openModal(elements.topUpIframeModal);
  }

  const topupIframeButton = document.getElementById("top-up-iframe-button");
  if (topupIframeButton) {
    topupIframeButton.addEventListener("click", () => {
      const iframe = document.getElementById("topupIframe");
      iframe.src = "about:blank";
      closeModal(elements.topUpIframeModal);
    });
  }

  // EFT Payment Form Submission
  const eftPaymentForm = document.getElementById("eft-payment-form");
  if (eftPaymentForm) {
    const serviceElement = document.getElementById("eft-payment-service");
    const service = serviceElement.value;

    const amountElement = document.getElementById("eft-payment-amount");
    const amountComputationElement = document.getElementById(
      "eft-payment-amount-computation"
    );

    amountElement.addEventListener("blur", () => {
      getAmountFee(
        amountElement,
        state.availableBalance,
        service === paymentService.standard
          ? chargeComponents.standardPayment
          : chargeComponents.realtimePayment,
        amountComputationElement
      );
    });

    serviceElement.addEventListener("change", (event) => {
      getAmountFee(
        amountElement,
        state.availableBalance,
        event.target.value === paymentService.standard
          ? chargeComponents.standardPayment
          : chargeComponents.realtimePayment,
        amountComputationElement
      );
    });

    eftPaymentForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (
        amountComputationElement.classList.contains("amount-computation-error")
      ) {
        showToast(amountComputationElement.textContent, true);
        return;
      } else {
        state.recipientSNSI = document.getElementById(
          "eft-payment-recipient"
        ).value;
        const amount = parseFloat(amountElement.value);
        const reference = document.getElementById(
          "eft-payment-reference"
        ).value;

        if (!amount || amount <= 0 || !state.recipientSNSI) {
          showToast("Please fill out all required fields.", true);
          return;
        }

        if (amount > state.loggedInUser.balance) {
          showToast("Insufficient funds.", true);
          return;
        }

        const recipientName =
          state.loggedInUser.recipients.find(
            (x) => x.snsi === state.recipientSNSI
          )?.name ?? "Recipient";

        showToast(
          `Processing ${service} EFT of R${amount.toFixed(
            2
          )} to ${recipientName}...`
        );

        const recipientRes = await fetch("/recipient", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${state.networkToken}`,
            snsi: state.recipientSNSI,
          },
        });

        const recipientResponse = await recipientRes.json();

        if (recipientResponse?.data?.name) {
          const recipient = recipientResponse?.data;

          const selectedService = document.getElementById(
            "eft-payment-service"
          );

          const payload = {
            msisdn: state.loggedInUser.msisdn,
            amount: amount,
            serviceType: selectedService.value,
            recipient: {
              snsi: state.recipientSNSI,
            },
            referenceSource: reference ?? recipient.reference.source,
            referenceDestination: recipient.reference.destination,
            notificationMsisdn: recipient.config.notification.msisdn,
          };

          const eftRes = await fetch("/wallet/pay/eft", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${state.networkToken}`,
            },
            body: JSON.stringify({ payload: payload }),
          });

          const eftResponse = await eftRes.json();
          if (eftResponse?.error) {
            showToast(eftResponse.error, true);
          } else {
            showToast("Successfully sent an EFT to the recipient.");
            await getWallet();

            renderTransactionList();
            renderPagination();

            closeModal(elements.eftPaymentModal);
            eftPaymentForm.reset();
            resetAmountComputationFee(amountComputationElement);
          }
        } else {
          showToast(recipientResponse.error, true);
        }
      }
    });

    document
      .getElementById("eft-add-recipient-link")
      .addEventListener("click", () => {
        state.reloadEftModal = true;
        closeModal(elements.eftPaymentModal);
        openModal(elements.recipientsModal);
      });
  }

  // Cash Out Method buttons in the main cash-out modal
  const cashOutAtmBtn = document.getElementById("cash-out-atm-method-btn");
  if (cashOutAtmBtn) {
    cashOutAtmBtn.addEventListener("click", () => {
      closeModal(document.getElementById("cash-out-modal"));
      // const mobileInput = document.getElementById("atm-cash-out-mobile");
      // mobileInput.value = state.msisdn;

      openModal(elements.atmCashOutDetailsModal);
    });
  }

  const cashOutRetailBtn = document.getElementById(
    "cash-out-retail-method-btn"
  );
  if (cashOutRetailBtn) {
    cashOutRetailBtn.addEventListener("click", () => {
      closeModal(document.getElementById("cash-out-modal"));
      openModal(elements.retailCashOutDetailsModal);
    });
  }

  // --- PAYSLIP REQUEST LOGIC ---
  async function handlePayslipRequest() {
    const requestButton = document.getElementById("request-payslip-button");
    const originalButtonText = requestButton.innerHTML;

    try {
      const payslipDateInput = document.getElementById("payslip-date");
      const selectedMonth = payslipDateInput.value; // Format: "YYYY-MM"

      if (!selectedMonth) {
        showToast("Please select a month for the payslip.", true);
        return;
      }

      // Disable button and show loading state
      requestButton.disabled = true;
      requestButton.innerHTML = "<span>Sending...</span>";

      // Use the logged-in user's details
      const currentUser = {
        name: `${state.loggedInUser.firstName} ${state.loggedInUser.lastName}`,
        email: state.loggedInUser.email,
      };

      // The URL for your backend server
      const backendUrl = "http://localhost:3000/send-payslip"; // Ensure this matches your app-server.js port

      const response = await fetch(backendUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: currentUser.name,
          email: currentUser.email,
          // Format "YYYY-MM" to "Month Year" e.g., "July 2024"
          month: new Date(selectedMonth + "-02").toLocaleString("default", {
            month: "long",
            year: "numeric",
          }),
        }),
      });

      const result = await response.json();

      if (result.success) {
        showToast(result.message);
        closeModal(document.getElementById("request-payslip-modal"));
      } else {
        showToast("Error: " + result.error, true);
      }
    } catch (error) {
      console.error("Failed to send payslip request:", error);
      showToast("A network error occurred. Please try again.", true);
    } finally {
      // Re-enable button and restore original text
      requestButton.disabled = false;
      requestButton.innerHTML = originalButtonText;
    }
  }

  // --- INITIALIZATION ---
  setupEventListeners();
  lucide.createIcons(); // Initial icon render
});
