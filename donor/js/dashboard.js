// js/dashboard.js

class DashboardManager {
  constructor() {
    this.charts = {};
    
    // Initialize system state in localStorage if not exists
    if (!localStorage.getItem("chainhope_disbursements")) {
      localStorage.setItem("chainhope_disbursements", JSON.stringify([
        {
          id: "req-1",
          campaignId: "disaster-relief-yagi",
          amount: 5000,
          purpose: "Mua xuồng cứu hộ và áo phao khẩn cấp cho vùng lũ lụt Yên Bái.",
          status: "approved",
          txHash: "0x12b58ef8a11394c8e76c123ea34e568f12b58ef8a11394c8e76c123ea34e568f"
        },
        {
          id: "req-2",
          campaignId: "reforestation-tay-nguyen",
          amount: 2500,
          purpose: "Thu mua 10,000 cây giống keo tai tượng và lim xanh phủ xanh đồi trọc Quảng Ninh.",
          status: "pending",
          txHash: null
        },
        {
          id: "req-3",
          campaignId: "disaster-relief-ojb",
          amount: 7000,
          purpose: "Mua 200 túi gạo cứu trợ và thuốc men cơ bản hỗ trợ đồng bào.",
          status: "pending",
          txHash: null
        }
      ]));
    }

    if (!localStorage.getItem("chainhope_blacklist")) {
      localStorage.setItem("chainhope_blacklist", JSON.stringify(["0xbadf00dabc1234567890abcdef1234567890abcd"]));
    }

    if (!localStorage.getItem("chainhope_platform_fee")) {
      localStorage.setItem("chainhope_platform_fee", "1.0");
    }

    if (!localStorage.getItem("chainhope_active_chains")) {
      localStorage.setItem("chainhope_active_chains", JSON.stringify(["ETH", "Polygon", "BSC"]));
    }

    const savedLogs = localStorage.getItem("chainhope_node_logs");
    if (!savedLogs || JSON.parse(savedLogs).length < 5) {
      localStorage.setItem("chainhope_node_logs", JSON.stringify([
        "[INFO] ChainHope Blockchain Node initialized successfully.",
        "[INFO] Block height synchronized to #189,452.",
        "[INFO] Oracle compliance module active.",
        "[INFO] Listening for smart contract state alterations.",
        "[WARN] Block propagation delay detected: 1.2s on Node #4",
        "[AUDIT] Financial audit task verified for campaign: Northern Vietnam Typhoon Yagi Flood Relief.",
        "[INFO] Ledger state synchronized with CertiK Oracle.",
        "[AUDIT] Disbursement request for $4,125.00 matched with Invoice #INV-2026-089.",
        "[INFO] Gas price normalized to 28 Gwei.",
        "[WARN] Connection warning: RPC endpoint latency spikes.",
        "[INFO] New block parsed #189,453 with 4 active transactions."
      ]));
    }

    // Initialize user accounts directory
    const savedUsers = localStorage.getItem("chainhope_users");
    const needsUserReset = !savedUsers || JSON.parse(savedUsers).length < 11 || JSON.parse(savedUsers)[1].wallet === "0x2D78aB4d6032B7bb84BebD6e59B4B27C17aCc09c";
    if (needsUserReset) {
      localStorage.setItem("chainhope_users", JSON.stringify([
        { name: "Donor Supporter", email: "donor@chainhope.org", wallet: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e", role: "donor", status: "active" },
        { name: "Blue Cross NGO", email: "ngo@chainhope.org", wallet: "0x71C22905B2096C6b7440938479e09d57a918a9B8", role: "ngo", status: "active" },
        { name: "Auditor Validator", email: "auditor@chainhope.org", wallet: "0x89D24A6b4Cc32B7bb84BebD6e59B4B27C17aCc11a", role: "auditor", status: "active" },
        { name: "System Admin", email: "admin@chainhope.org", wallet: "0x99D24A6b4Cc32B7bb84BebD6e59B4B27C17aCc22b", role: "admin", status: "active" },
        { name: "Emma Watson", email: "emma.watson@gmail.com", wallet: "0x5A123049FdBcc83D5aDe9808d4C27e90956CdA89", role: "donor", status: "active" },
        { name: "Greenpeace East Asia", email: "greenpeace@gmail.com", wallet: "0x3eE25227B2B209e99a40954b51A18d9D945CaA6c", role: "ngo", status: "active" },
        { name: "Red Cross Intl", email: "redcross@gmail.com", wallet: "0x71C22905B2096C6b7440938479e09d57a918a9B8", role: "ngo", status: "active" },
        { name: "CertiK Security Audit", email: "sec_auditor@certik.org", wallet: "0x789bCa6291C22905B2096C6b744093847e09d57a", role: "auditor", status: "active" },
        { name: "John Doe", email: "john.doe@yahoo.com", wallet: "0x6e838778b7ef493389256247c4514b356e838778", role: "donor", status: "active" },
        { name: "Spammer Wallet", email: "spammer@scam.com", wallet: "0xbadf00dabc1234567890abcdef1234567890abcd", role: "donor", status: "suspended" },
        { name: "Hacker Wallet", email: "hacker@exploit.io", wallet: "0xdeadbeef10101010101010101010101010101010", role: "donor", status: "suspended" }
      ]));
    }
  }

  escapeHTML(str) {
    if (!str || str === "undefined") return "";
    return str.toString()
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  init() {
    this.setupAuthListeners();
    this.setupCampaignForm();
    this.setupNGOForms();
    this.setupModalClosers();
    
    // Listen for custom events
    window.addEventListener("authChanged", () => this.renderDashboard());
    window.addEventListener("walletUpdated", () => this.renderDashboard());
    window.addEventListener("ledgerUpdated", () => this.renderDashboard());
    
    // Start block increment simulation
    setInterval(() => this.simulateNodeActivity(), 8000);
    
    this.renderDashboard();
  }

  // Simulator for blockchain height
  simulateNodeActivity() {
    const logs = JSON.parse(localStorage.getItem("chainhope_node_logs") || "[]");
    const isVi = window.currentLang === "vi";
    
    const blockNum = Math.floor(Math.random() * 5) + 1;
    const txNum = Math.floor(Math.random() * 15);
    const newLog = isVi 
      ? `[INFO] Đã xác thực khối #${(189452 + logs.length).toLocaleString()} (${txNum} giao dịch)`
      : `[INFO] Verified block #${(189452 + logs.length).toLocaleString()} (${txNum} transactions)`;
      
    logs.push(newLog);
    if (logs.length > 50) logs.shift(); // Cap logs
    localStorage.setItem("chainhope_node_logs", JSON.stringify(logs));
    
    // Dispatch event to refresh admin UI if active
    window.dispatchEvent(new CustomEvent("nodeLogUpdated"));
  }

  setupAuthListeners() {
    // Login Form Submit
    const form = document.getElementById("auth-login-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = document.getElementById("auth-input-email").value.trim();
        const password = document.getElementById("auth-input-password").value;
        const errorEl = document.getElementById("auth-error-msg");
        
        const success = window.auth.login(email, password);
        if (success) {
          if (errorEl) errorEl.style.display = "none";
          form.reset();
          // Confetti on login success
          if (typeof confetti === "function") {
            confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
          }
        } else {
          if (errorEl) errorEl.style.display = "block";
        }
      });
    }

    // Anonymous Login Button
    const btnAnon = document.getElementById("btn-login-anon");
    if (btnAnon) {
      btnAnon.addEventListener("click", () => {
        window.auth.loginAsAnonymous();
      });
    }

    // Logout Buttons
    const btnLogout = document.getElementById("btn-auth-logout");
    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        window.auth.logout();
      });
    }

    const btnHeaderLogout = document.getElementById("btn-header-logout");
    if (btnHeaderLogout) {
      btnHeaderLogout.addEventListener("click", () => {
        window.auth.logout();
      });
    }
  }

  setupModalClosers() {
    document.querySelectorAll(".close-modal").forEach(btn => {
      btn.onclick = (e) => {
        e.target.closest(".modal-overlay").style.display = "none";
      };
    });
  }

  setupCampaignForm() {
    const form = document.getElementById("campaign-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      
      const titleVi = document.getElementById("new-camp-title-vi").value.trim();
      const titleEn = document.getElementById("new-camp-title-en").value.trim();
      const target = parseFloat(document.getElementById("new-camp-target").value) || 1000;
      const descVi = document.getElementById("new-camp-desc-vi").value.trim();
      const descEn = document.getElementById("new-camp-desc-en").value.trim();
      const wallet = document.getElementById("new-camp-wallet").value.trim();
      const imageEl = document.getElementById("new-camp-image");
      const image = imageEl && imageEl.value.trim() ? imageEl.value.trim() : "images/campaigns/relief.jpg";
      const cat = document.getElementById("new-camp-category").value;
      
      const deadline = document.getElementById("new-camp-deadline").value;
      const whyVi = document.getElementById("new-camp-why-vi").value.trim();
      const whyEn = document.getElementById("new-camp-why-en").value.trim();
      const checkedTokens = Array.from(document.querySelectorAll('input[name="new-camp-tokens"]:checked')).map(el => el.value);

      const user = window.auth.getCurrentUser();
      if (!user || user.role !== "ngo") return;

      const id = titleEn.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
      const newCamp = {
        id: id,
        titleVi: titleVi,
        titleEn: titleEn,
        charityVi: user.name,
        charityEn: user.name,
        category: cat,
        walletAddress: wallet,
        raisedUSD: 0,
        targetUSD: target,
        descriptionVi: descVi,
        descriptionEn: descEn,
        whyDonateVi: whyVi,
        whyDonateEn: whyEn,
        image: image,
        status: "pending",
        deadline: deadline,
        acceptedTokens: checkedTokens,
        chain: "ETH",
        expenseProofs: [],
        updates: []
      };

      const campaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
      campaigns.push(newCamp);
      localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
      window.campaigns = campaigns;

      document.getElementById("campaign-modal").style.display = "none";
      form.reset();
      this.renderDashboard();
      
      // Dispatch custom update event
      window.dispatchEvent(new CustomEvent("campaignsUpdated"));
      
      this.logSystemEvent(`NGO created campaign ${id} (status: pending verification)`);
      alert(window.currentLang === "vi" ? "Đã tạo chiến dịch thành công! Đang chờ kiểm duyệt." : "Campaign created successfully! Awaiting auditor verification.");
    });
  }

  setupNGOForms() {
    // Submit Disbursement Request
    const disburseForm = document.getElementById("ngo-disburse-form");
    if (disburseForm) {
      disburseForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const campId = document.getElementById("ngo-disburse-camp-select").value;
        const amount = parseFloat(document.getElementById("ngo-disburse-amount").value);
        const purpose = document.getElementById("ngo-disburse-purpose").value.trim();

        const requests = JSON.parse(localStorage.getItem("chainhope_disbursements") || "[]");
        const newReq = {
          id: "req-" + Date.now(),
          campaignId: campId,
          amount: amount,
          purpose: purpose,
          status: "pending",
          txHash: null
        };
        requests.push(newReq);
        localStorage.setItem("chainhope_disbursements", JSON.stringify(requests));
        
        document.getElementById("ngo-disburse-modal").style.display = "none";
        disburseForm.reset();
        this.renderDashboard();
        
        this.logSystemEvent(`NGO requested disbursement of $${amount} for campaign ${campId}`);
        alert(window.currentLang === "vi" ? "Đã gửi yêu cầu giải ngân lên hệ thống!" : "Disbursement request submitted!");
      });
    }

    // Submit Expense Proof
    const expenseForm = document.getElementById("ngo-expense-form");
    if (expenseForm) {
      expenseForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const campId = document.getElementById("ngo-expense-camp-select").value;
        const amount = parseFloat(document.getElementById("ngo-expense-amount").value);
        const desc = document.getElementById("ngo-expense-desc").value.trim();
        const partner = document.getElementById("ngo-expense-partner").value.trim();
        const txhash = document.getElementById("ngo-expense-txhash").value.trim();
        const fileInput = document.getElementById("ngo-expense-proof-file");
        let proofUrl = document.getElementById("ngo-expense-proof-url").value.trim();
        
        const saveProof = (url) => {
          const campaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
          const camp = campaigns.find(c => c.id === campId);
          if (camp) {
            if (!camp.expenseProofs) camp.expenseProofs = [];
            camp.expenseProofs.push({
              date: new Date().toISOString().split('T')[0],
              amount: amount,
              desc: desc,
              partner: partner,
              txHash: txhash,
              proofUrl: url || proofUrl || "hoadon_aophao_3000usd.jpg",
              status: "pending"
            });
            localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
            window.campaigns = campaigns;
          }

          document.getElementById("ngo-expense-modal").style.display = "none";
          expenseForm.reset();
          this.renderDashboard();
          
          this.logSystemEvent(`NGO uploaded expense proof of $${amount} for campaign ${campId}`);
          alert(window.currentLang === "vi" ? "Đăng tải minh chứng chi tiêu thành công!" : "Expense proof submitted!");
        };

        if (fileInput && fileInput.files && fileInput.files[0]) {
          const reader = new FileReader();
          reader.onload = function(evt) {
            saveProof(evt.target.result);
          };
          reader.readAsDataURL(fileInput.files[0]);
        } else {
          saveProof(proofUrl);
        }
      });
    }

    // Submit Thank You Message
    const thanksForm = document.getElementById("ngo-thanks-form");
    if (thanksForm) {
      thanksForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const recipient = document.getElementById("ngo-thanks-recipient").value;
        const msg = document.getElementById("ngo-thanks-message").value.trim();
        
        this.logSystemEvent(`NGO sent thank-you update to donor: ${recipient}`);
        document.getElementById("ngo-thanks-modal").style.display = "none";
        thanksForm.reset();
        alert(window.currentLang === "vi" ? "Đã gửi lời cảm ơn tới nhà tài trợ!" : "Thank-you message sent successfully!");
      });
    }

    // Submit Auditor Rejection reason form
    const rejectForm = document.getElementById("auditor-reject-form");
    if (rejectForm) {
      rejectForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const campId = document.getElementById("auditor-reject-camp-id").value;
        const reason = document.getElementById("auditor-reject-reason").value.trim();
        
        const campaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
        const idx = campaigns.findIndex(c => c.id === campId);
        if (idx !== -1) {
          campaigns[idx].status = "rejected";
          campaigns[idx].rejectionReason = reason;
          localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
          window.campaigns = campaigns;
          
          this.logSystemEvent(`Auditor rejected campaign ${campId}. Reason: ${reason}`);
          window.dispatchEvent(new CustomEvent("campaignsUpdated"));
          
          document.getElementById("auditor-reject-modal").style.display = "none";
          rejectForm.reset();
          this.renderDashboard();
          alert(window.currentLang === "vi" ? "Đã từ chối chiến dịch và lưu lý do!" : "Campaign rejected and reason saved!");
        }
      });
    }
  }

  logSystemEvent(msg) {
    const logs = JSON.parse(localStorage.getItem("chainhope_node_logs") || "[]");
    logs.push(`[INFO] ${msg}`);
    if (logs.length > 50) logs.shift();
    localStorage.setItem("chainhope_node_logs", JSON.stringify(logs));
  }

  renderDashboard() {
    const isVi = window.currentLang === "vi";
    const user = window.auth.getCurrentUser();
    
    const gate = document.getElementById("global-login-gate");
    const container = document.getElementById("dashboard-content-area");
    
    // Nav bar elements
    const statusDisp = document.getElementById("user-status-display");
    const headerLogout = document.getElementById("btn-header-logout");

    if (!user) {
      if (gate) gate.style.display = "block";
      if (statusDisp) statusDisp.style.display = "none";
      if (headerLogout) headerLogout.style.display = "none";
      return;
    }

    if (gate) gate.style.display = "none";
    
    // Update Header Status Banner
    if (statusDisp) {
      const roleIcon = user.role === "admin" ? "fa-user-shield" : user.role === "auditor" ? "fa-user-check" : user.role === "ngo" ? "fa-building-ngo" : "fa-user";
      let shortName = user.name;
      if (user.role === "admin") shortName = "Admin";
      if (user.role === "ngo") shortName = "NGO";
      if (user.role === "auditor") shortName = "Auditor";
      if (user.role === "donor") shortName = "Donor";
      statusDisp.innerHTML = `<i class="fas ${roleIcon}"></i><span style="margin-left:6px;">${shortName}</span>`;
      statusDisp.style.display = "inline-flex";
      statusDisp.style.alignItems = "center";
    }
    if (headerLogout) {
      headerLogout.style.display = "inline";
    }

    // Render title of role-dashboard
    const titleEl = document.getElementById("role-dash-title");
    const subtitleEl = document.getElementById("role-dash-subtitle");
    
    if (titleEl && subtitleEl) {
      if (user.role === "donor") {
        titleEl.textContent = isVi ? translations.vi.dashRoleDonor : translations.en.dashRoleDonor;
        subtitleEl.textContent = isVi ? "Quản lý dòng tiền đã trao tặng và các chứng chỉ đóng đóng góp chuỗi khối." : "Monitor your contributions impact and certified on-chain records.";
      } else if (user.role === "ngo") {
        titleEl.textContent = isVi ? translations.vi.dashRoleCharity : translations.en.dashRoleCharity;
        subtitleEl.textContent = isVi ? "Cổng quản trị dành cho Tổ chức phi chính phủ quản lý chiến dịch và cập nhật chi tiêu." : "NGO portal for managing campaigns, requesting disbursements, and uploading spending proof.";
      } else if (user.role === "auditor") {
        titleEl.textContent = isVi ? "Cổng Kiểm toán & Giám sát Minh bạch" : "Transparency Auditing & Oracle Portal";
        subtitleEl.textContent = isVi ? "Đối soát minh chứng chi tiêu của Tổ chức từ thiện và cấp quyền giải ngân dòng tiền." : "Audit NGO spending reports, approve campaigns, and verify disbursements.";
      } else if (user.role === "admin") {
        titleEl.textContent = isVi ? "Cổng Quản trị viên hệ thống" : "System Control Center";
        subtitleEl.textContent = isVi ? "Cấu hình tham số cổng thanh toán Web3, quản lý quyền ví và theo dõi log node." : "Configure platform fee percentages, blacklists, networks, and view node logs.";
      }
    }

    // Render content
    if (user.role === "donor") {
      this.renderDonorDashboard(container, isVi);
    } else if (user.role === "ngo") {
      this.renderCharityDashboard(container, isVi);
    } else if (user.role === "auditor") {
      this.renderAuditorDashboard(container, isVi);
    } else if (user.role === "admin") {
      this.renderAdminDashboard(container, isVi);
    }
  }

  exportFinancialReport() {
    const isVi = window.currentLang === "vi";
    const txs = window.explorer.getAll();
    const user = window.auth.getCurrentUser();
    if (!user) return;

    let myTxs = txs;
    if (user.isWallet) {
      myTxs = txs.filter(tx => tx.donor.toLowerCase() === user.walletAddress.toLowerCase() || tx.donor === "Anonymous");
    } else if (!user.isAnonymous) {
      myTxs = txs.filter(tx => tx.donorEmail === user.email);
    }

    if (myTxs.length === 0) {
      alert(isVi ? "Không có dữ liệu giao dịch để xuất báo cáo!" : "No transaction data available to export!");
      return;
    }

    // Generate CSV Header
    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += isVi 
      ? "Mã giao dịch (TxHash),Thời gian,Chiến dịch,Số lượng Crypto,Đơn vị,Giá trị quy đổi (USD),Trạng thái\n"
      : "Transaction Hash (TxHash),Timestamp,Campaign,Crypto Amount,Coin,Value (USD),Status\n";

    // Generate rows
    myTxs.forEach(tx => {
      const camp = (window.campaigns || window.defaultCampaigns).find(c => c.id === tx.campaignId);
      const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : (tx.campaignId || "Donation");
      const date = new Date(tx.timestamp).toLocaleString();
      const cleanTitle = campTitle.replace(/"/g, '""'); // escape double quotes
      
      csvContent += `"${tx.txHash}","${date}","${cleanTitle}",${tx.amountCrypto},"${tx.coin}",${tx.amountUSD},"${tx.status}"\n`;
    });

    // Trigger download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Bao-cao-tai-chinh-donor-${user.name.replace(/\s+/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // DONOR DASHBOARD RENDERER
  renderDonorDashboard(container, isVi) {
    const txs = window.explorer.getAll();
    const user = window.auth.getCurrentUser();
    
    // Filter donor transactions
    let myTxs = txs;
    if (user.isWallet) {
      myTxs = txs.filter(tx => tx.donor.toLowerCase() === user.walletAddress.toLowerCase() || tx.donor === "Anonymous");
    } else if (!user.isAnonymous) {
      myTxs = txs.filter(tx => tx.donorEmail === user.email);
    }

    const totalUSD = myTxs.reduce((sum, tx) => sum + tx.amountUSD, 0);
    const totalTransactions = myTxs.length;

    const meals = Math.round(totalUSD * 0.2);
    const trees = Math.round(totalUSD * 0.05);
    const water = Math.round(totalUSD * 5);
    const scholarships = Math.round(totalUSD * 0.002 * 10) / 10; 

    // Badges logic
    const badges = [];
    if (totalTransactions > 0) {
      badges.push({ id: "badge-first", nameVi: "Giao dịch đầu tiên", nameEn: "First Transaction", icon: "fa-rocket", color: "#0066cc" });
    }
    if (totalUSD >= 5000) {
      badges.push({ id: "badge-generous", nameVi: "Nhà tài trợ Vàng", nameEn: "Gold Philanthropist", icon: "fa-crown", color: "#d97706" });
    } else if (totalUSD >= 1000) {
      badges.push({ id: "badge-silver", nameVi: "Nhà tài trợ Bạc", nameEn: "Silver Philanthropist", icon: "fa-award", color: "#475569" });
    }
    
    const hasEnvironmentTx = myTxs.some(tx => {
      const camp = (window.campaigns || window.defaultCampaigns).find(c => c.id === tx.campaignId);
      return camp && camp.category === "environment";
    });
    if (hasEnvironmentTx) {
      badges.push({ id: "badge-eco", nameVi: "Vệ binh Xanh", nameEn: "Eco Guardian", icon: "fa-leaf", color: "#10b981" });
    }

    let badgeHTML = badges.map(b => `
      <div class="badge-card" style="border-color: ${b.color}30;">
        <i class="fas ${b.icon}" style="color: ${b.color}; font-size: 1.8rem; margin-bottom: 8px;"></i>
        <span>${isVi ? b.nameVi : b.nameEn}</span>
      </div>
    `).join("");

    if (badges.length === 0) {
      badgeHTML = `<p class="empty-state" style="grid-column: span 3;">${isVi ? "Chưa có danh hiệu. Hãy quyên góp!" : "No achievements yet. Make your first donation!"}</p>`;
    }

    let tableRows = myTxs.map(tx => {
      const camp = (window.campaigns || window.defaultCampaigns).find(c => c.id === tx.campaignId);
      const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : (tx.campaignId || "Quyên góp");
      return `
        <tr>
          <td><code class="tx-hash-link" onclick="app.showTxDetails('${tx.txHash}')">${tx.txHash.slice(0, 10)}...</code></td>
          <td>${campTitle}</td>
          <td>${tx.amountCrypto} ${tx.coin}</td>
          <td style="color: var(--success); font-weight:600;">$${tx.amountUSD.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
          <td>
            <button class="secondary-btn" style="padding: 4px 8px; font-size: 0.72rem;" onclick="app.downloadTaxReceipt(${JSON.stringify(tx).replace(/"/g, '&quot;')})">
              <i class="fas fa-file-download"></i> PDF
            </button>
          </td>
        </tr>
      `;
    }).join("");

    if (myTxs.length === 0) {
      tableRows = `<tr><td colspan="5" class="empty-state-table">${isVi ? "Không tìm thấy giao dịch nào." : "No transactions found."}</td></tr>`;
    }

    // Build Treasury Progress Breakdown for campaigns donated to
    const donatedCampIds = [...new Set(myTxs.map(tx => tx.campaignId))];
    const campaignsList = window.campaigns || window.defaultCampaigns;
    const disbursements = JSON.parse(localStorage.getItem("chainhope_disbursements") || "[]");

    let progressCardsHTML = donatedCampIds.map(campId => {
      const camp = campaignsList.find(c => c.id === campId);
      if (!camp) return "";
      
      const campApprovedReqs = disbursements.filter(r => r.campaignId === campId && r.status === "approved");
      const totalDisbursed = campApprovedReqs.reduce((sum, r) => sum + r.amount, 0);
      const remainingBalance = Math.max(0, camp.raisedUSD - totalDisbursed);
      const percentage = camp.raisedUSD > 0 ? Math.round((totalDisbursed / camp.raisedUSD) * 100) : 0;

      let proofsHTML = "";
      if (camp.expenseProofs && camp.expenseProofs.length > 0) {
        proofsHTML = `
          <div style="margin-top: 12px; border-top: 1px dashed var(--border-color); padding-top: 8px;">
            <div style="font-size:0.75rem; font-weight:600; color:var(--primary); margin-bottom:6px; display:flex; align-items:center; gap:4px;">
              <i class="fas fa-receipt" style="color:var(--accent-gold);"></i> ${isVi ? "Hóa đơn chi tiêu thực địa chứng thực:" : "Verified field expense invoices:"}
            </div>
            <div style="display:flex; flex-direction:column; gap:6px; max-height: 180px; overflow-y: auto;">
              ${camp.expenseProofs.map(p => `
                <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-gray); padding:6px 10px; border-radius:var(--radius-sm); font-size:0.75rem; border:1px solid rgba(0,0,0,0.03);">
                  <div style="display:flex; flex-direction:column; gap:2px; max-width: 65%;">
                    <span style="font-weight:600; color:var(--text-dark); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${this.escapeHTML(p.desc || p.description || p.purpose || (isVi ? "Chi tiêu thực địa" : "Field expense"))}</span>
                    <span style="font-size:0.68rem; color:var(--text-muted);">${p.date}</span>
                  </div>
                  <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end;">
                    <strong style="color:var(--success);">$${p.amount.toLocaleString()}</strong>
                    <a href="${p.proofUrl}" target="_blank" style="color:var(--accent-gold); font-size:0.68rem; text-decoration:none; font-weight:600; display:flex; align-items:center; gap:2px; margin-top:2px;">
                      <i class="fas fa-external-link-alt"></i> ${isVi ? "Hóa đơn" : "Invoice"}
                    </a>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      }

      return `
        <div class="dash-panel" style="padding: 15px; border-color: rgba(197, 168, 128, 0.15); display: flex; flex-direction: column; gap: 8px;">
          <h4 style="margin:0; color:var(--primary); font-family:var(--font-heading); font-size:1rem;">${this.escapeHTML(isVi ? camp.titleVi : camp.titleEn)}</h4>
          <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:var(--text-muted);">
            <span>${isVi ? "Nhận: " : "Received: "}<strong>$${camp.raisedUSD.toLocaleString()}</strong></span>
            <span>${isVi ? "Giải ngân: " : "Disbursed: "}<strong style="color:var(--success);">$${totalDisbursed.toLocaleString()} (${percentage}%)</strong></span>
            <span>${isVi ? "Tồn: " : "Remaining: "}<strong style="color:var(--accent-gold);">$${remainingBalance.toLocaleString()}</strong></span>
          </div>
          <div class="progress-bar-container" style="height:6px; background-color:var(--bg-gray-dark); border-radius:3px; overflow:hidden;">
            <div style="width:${percentage}%; height:100%; background-color:var(--success); transition: width 0.4s ease;"></div>
          </div>
          ${proofsHTML}
        </div>
      `;
    }).join("");

    if (!progressCardsHTML) {
      progressCardsHTML = `<p class="empty-state" style="grid-column:span 2;">${isVi ? "Đóng góp vào các chiến dịch để theo dõi báo cáo giải ngân." : "Donate to campaigns to track allocation metrics."}</p>`;
    }

    const walletText = user.walletAddress 
      ? `<code style="font-family: monospace; font-size:0.8rem; background: var(--bg-gray-dark); padding: 2px 6px; border-radius: var(--radius-sm); word-break: break-all;">${user.walletAddress}</code>` 
      : (window.wallet.isConnected 
          ? `<code style="font-family: monospace; font-size:0.8rem; background: var(--bg-gray-dark); padding: 2px 6px; border-radius: var(--radius-sm); word-break: break-all;">${window.wallet.address}</code>` 
          : `<span style="color:var(--text-muted); font-style:italic;">${isVi ? "Chưa kết nối ví Web3" : "No Web3 wallet connected"}</span>`);

    const profileHTML = `
      <div class="dash-panel">
        <h3 class="dash-panel-title"><i class="fas fa-user-circle"></i> ${isVi ? "Thông tin Nhà hảo tâm" : "Supporter Profile"}</h3>
        <div style="display:flex; flex-direction:column; gap:10px; font-size:0.88rem; color:var(--text-dark);">
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding-bottom:6px;">
            <span style="color:var(--text-muted);">${isVi ? "Họ và tên:" : "Name:"}</span>
            <strong style="color:var(--primary);">${this.escapeHTML(user.name)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding-bottom:6px;">
            <span style="color:var(--text-muted);">${isVi ? "Email đăng ký:" : "Email:"}</span>
            <strong>${this.escapeHTML(user.email)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding-bottom:6px; align-items:center;">
            <span style="color:var(--text-muted);">${isVi ? "Ví điện tử:" : "Connected Wallet:"}</span>
            <span>${walletText}</span>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="color:var(--text-muted);">${isVi ? "Trạng thái:" : "Status:"}</span>
            <span class="compliance-stamp verified" style="font-size:0.7rem; padding: 2px 8px; border-radius: 10px; display:inline-flex; align-items:center; gap:3px;"><i class="fas fa-check-circle"></i> ${isVi ? "Tài khoản Hợp lệ" : "Verified Account"}</span>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = `
      <div class="dashboard-grid">
        ${profileHTML}
        <div class="dash-panel">
          <h3 class="dash-panel-title"><i class="fas fa-chart-line"></i> ${isVi ? "Thống kê đóng góp" : "Donation Summary"}</h3>
          <div class="dash-stats-row">
            <div class="dash-stat-block">
              <div class="number">$${totalUSD.toLocaleString("en-US", {maximumFractionDigits: 0})}</div>
              <div class="label">${isVi ? "Tổng số tiền đã tặng" : "Total Invested"}</div>
            </div>
            <div class="dash-stat-block">
              <div class="number">${totalTransactions}</div>
              <div class="label">${isVi ? "Lượt quyên góp" : "Total Donations"}</div>
            </div>
          </div>
        </div>

        <div class="dash-panel">
          <h3 class="dash-panel-title"><i class="fas fa-trophy"></i> ${isVi ? translations.vi.donorBadges : translations.en.donorBadges}</h3>
          <div class="badges-grid">
            ${badgeHTML}
          </div>
        </div>

        <!-- Allocation tracking breakdown -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-arrows-spin"></i> ${isVi ? "Theo dõi Dòng tiền Giải ngân thực tế" : "Real-time Treasury Allocation & Disbursements"}</h3>
          <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:15px;">${isVi ? "Theo dõi chính xác tiền của bạn đã giải ngân bao nhiêu và còn tồn lại bao nhiêu trong quỹ của mỗi chiến dịch." : "Audit active allocations, tracking disbursed amounts versus remaining treasury balances on smart contracts."}</p>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:15px;">
            ${progressCardsHTML}
          </div>
        </div>

        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-heartbeat"></i> ${isVi ? translations.vi.donorOverview : translations.en.donorOverview}</h3>
          <p class="impact-desc" style="font-size:0.95rem; color:var(--text-muted); margin-bottom: 20px;">${isVi ? translations.vi.donorImpactScore : translations.en.donorImpactScore}</p>
          <div class="impact-cards-grid">
            <div class="impact-card">
              <i class="fas fa-utensils" style="color: #d97706;"></i>
              <div class="num">${meals}</div>
              <div class="lbl">${isVi ? translations.vi.impactMeals : translations.en.impactMeals}</div>
            </div>
            <div class="impact-card">
              <i class="fas fa-tree" style="color: #10b981;"></i>
              <div class="num">${trees}</div>
              <div class="lbl">${isVi ? translations.vi.impactTrees : translations.en.impactTrees}</div>
            </div>
            <div class="impact-card">
              <i class="fas fa-tint" style="color: #0066cc;"></i>
              <div class="num">${water.toLocaleString()}</div>
              <div class="lbl">${isVi ? translations.vi.impactWater : translations.en.impactWater}</div>
            </div>
            <div class="impact-card">
              <i class="fas fa-graduation-cap" style="color: #7c3aed;"></i>
              <div class="num">${scholarships}</div>
              <div class="lbl">${isVi ? translations.vi.impactScholarships : translations.en.impactScholarships}</div>
            </div>
          </div>
        </div>

        <div class="dash-panel full-width">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; flex-wrap:wrap; gap:10px; border-bottom:1px solid var(--border-color); padding-bottom:10px;">
            <h3 class="dash-panel-title" style="margin:0;"><i class="fas fa-history"></i> ${isVi ? translations.vi.donorHistory : translations.en.donorHistory}</h3>
            <button class="primary-btn" style="padding: 6px 12px; font-size: 0.75rem;" onclick="dashboard.exportFinancialReport()">
              <i class="fas fa-file-excel icon-margin"></i> ${isVi ? "Xuất báo cáo tài chính (.CSV)" : "Export Financial Report (.CSV)"}
            </button>
          </div>
          <div class="table-container" style="margin-top: 0; border: none;">
            <table class="donor-history-table">
              <thead>
                <tr>
                  <th>${isVi ? "Mã giao dịch" : "TxHash"}</th>
                  <th>${isVi ? "Dự án nhận" : "Campaign"}</th>
                  <th>${isVi ? "Số lượng" : "Crypto Amount"}</th>
                  <th>${isVi ? "Quy đổi USD" : "Value USD"}</th>
                  <th>${isVi ? "Chứng nhận biên lai" : "Tax Certificate"}</th>
                </tr>
              </thead>
              <tbody>
                ${tableRows}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // NGO/CHARITY DASHBOARD RENDERER
  renderCharityDashboard(container, isVi) {
    const txs = window.explorer.getAll();
    const currentUser = window.auth.getCurrentUser();
    const campaigns = (window.campaigns || window.defaultCampaigns).filter(c => 
      c.charityVi === currentUser?.name || 
      c.charityEn === currentUser?.name || 
      currentUser?.email === "ngo@chainhope.org"
    );
    
    // NGO Balances computation
    const totalRaised = campaigns.reduce((sum, c) => sum + c.raisedUSD, 0);
    
    const disbursements = JSON.parse(localStorage.getItem("chainhope_disbursements") || "[]");
    const ngoReqs = disbursements.filter(r => campaigns.some(c => c.id === r.campaignId));
    
    const totalDisbursed = ngoReqs.filter(r => r.status === "approved").reduce((sum, r) => sum + r.amount, 0);
    const totalPending = ngoReqs.filter(r => r.status === "pending").reduce((sum, r) => sum + r.amount, 0);

    // Active campaigns table mapping with active status tab filter
    const activeFilter = this.activeNgoFilter || "all";
    const filteredCampaigns = campaigns.filter(c => {
      const status = c.status || "active";
      if (activeFilter === "all") return true;
      return status === activeFilter;
    });

    let campRows = filteredCampaigns.map(c => {
      const status = c.status || "active";
      const badgeClass = status === "active" ? "statusConfirmed" : status === "paused" ? "statusPending" : status === "completed" ? "statusConfirmed" : "statusFailed";
      const statusText = status === "active" ? (isVi ? "Hoạt động công khai" : "Live & Public") : 
                         status === "paused" ? (isVi ? "Tạm dừng" : "Paused") : 
                         status === "completed" ? (isVi ? "Đã kết thúc" : "Terminated") :
                         status === "pending" ? (isVi ? "Chờ duyệt KYC" : "Pending KYC") : (isVi ? "Bị từ chối" : "Rejected");
      
      const proofsCount = c.expenseProofs ? c.expenseProofs.length : 0;
      const updatesCount = c.updates ? c.updates.length : 0;
      
      let actionButtons = "";
      if (status === "active") {
        actionButtons = `
          <button class="secondary-btn" style="padding: 4px 8px; font-size: 0.72rem; color: var(--warning); border-color: var(--warning);" onclick="dashboard.toggleCampaignPause('${c.id}')">
            <i class="fas fa-pause"></i> ${isVi ? "Tạm dừng" : "Pause"}
          </button>
          <button class="secondary-btn" style="padding: 4px 8px; font-size: 0.72rem; color: var(--danger); border-color: var(--danger);" onclick="dashboard.terminateCampaign('${c.id}')">
            <i class="fas fa-times-circle"></i> ${isVi ? "Kết thúc" : "End"}
          </button>
          <button class="primary-btn" style="padding: 4px 8px; font-size: 0.72rem; background-color: var(--primary);" onclick="dashboard.addProgressUpdate('${c.id}')">
            <i class="fas fa-bullhorn"></i> ${isVi ? "Cập nhật" : "Update"}
          </button>
        `;
      } else if (status === "paused") {
        actionButtons = `
          <button class="primary-btn" style="padding: 4px 8px; font-size: 0.72rem;" onclick="dashboard.toggleCampaignPause('${c.id}')">
            <i class="fas fa-play"></i> ${isVi ? "Kích hoạt" : "Resume"}
          </button>
        `;
      } else if (status === "rejected") {
        actionButtons = `
          <button class="primary-btn" style="padding: 4px 8px; font-size: 0.72rem; background-color: var(--primary);" onclick="dashboard.resubmitCampaign('${c.id}')">
            <i class="fas fa-redo"></i> ${isVi ? "Gửi duyệt lại" : "Resubmit"}
          </button>
        `;
      } else {
        actionButtons = `<span style="font-size:0.75rem; color:var(--text-muted); font-style:italic;">No Actions Available</span>`;
      }

      const rejectReasonHTML = c.rejectionReason 
        ? `<div style="font-size:0.7rem; color:var(--danger); margin-top:4px;"><strong>Lý do từ chối:</strong> ${this.escapeHTML(c.rejectionReason)}</div>`
        : "";

      return `
        <tr>
          <td>
            <strong>${this.escapeHTML(isVi ? c.titleVi : c.titleEn)}</strong>
            ${rejectReasonHTML}
          </td>
          <td><span class="status-badge ${badgeClass}">${statusText}</span></td>
          <td>$${c.raisedUSD.toLocaleString("en-US")} / $${c.targetUSD.toLocaleString("en-US")}</td>
          <td>
            <span style="font-size:0.78rem; display:flex; flex-direction:column; gap:3px;">
              <span><i class="fas fa-file-invoice-dollar" style="color:var(--accent-gold); margin-right:3px;"></i> ${proofsCount} proofs</span>
              <span><i class="fas fa-bullhorn" style="color:var(--primary); margin-right:3px;"></i> ${updatesCount} updates</span>
            </span>
          </td>
          <td style="display:flex; gap:5px;">${actionButtons}</td>
        </tr>
      `;
    }).join("");

    if (filteredCampaigns.length === 0) {
      campRows = `<tr><td colspan="5" class="empty-state-table">${isVi ? "Không tìm thấy chiến dịch nào." : "No matching campaigns found."}</td></tr>`;
    }

    // NGO Disbursements list table with visual Multisig progress
    let disbursRows = ngoReqs.map(r => {
      const camp = campaigns.find(c => c.id === r.campaignId);
      const title = camp ? (isVi ? camp.titleVi : camp.titleEn) : r.campaignId;
      const statusClass = r.status === "approved" ? "statusConfirmed" : r.status === "rejected" ? "statusFailed" : "statusPending";
      const statusText = isVi ? translations.vi["auditStatus" + r.status.charAt(0).toUpperCase() + r.status.slice(1)] : translations.en["auditStatus" + r.status.charAt(0).toUpperCase() + r.status.slice(1)];
      const txHTML = r.txHash 
        ? `<code class="tx-hash-link" onclick="app.showTxDetails('${r.txHash}')">${r.txHash.slice(0, 10)}...</code>`
        : `<span style="color:var(--text-muted); font-style:italic;">N/A (Pending Audit)</span>`;

      // Multi-sig progress timeline visual
      let multisigHTML = "";
      if (r.status === "approved") {
        multisigHTML = `
          <div style="font-size:0.7rem; color:var(--success); display:flex; align-items:center; gap:4px; margin-top:4px; font-weight:600;">
            <i class="fas fa-check-circle"></i> 3/3 Signatures (Released On-chain)
          </div>
        `;
      } else if (r.status === "rejected") {
        multisigHTML = `
          <div style="font-size:0.7rem; color:var(--danger); display:flex; align-items:center; gap:4px; margin-top:4px; font-weight:600;">
            <i class="fas fa-times-circle"></i> Rejected by Auditor
          </div>
        `;
      } else {
        const sigs = r.signatures || 1;
        multisigHTML = `
          <div style="font-size:0.7rem; color:var(--warning); display:flex; flex-direction:column; gap:2px; margin-top:4px; font-weight:600;">
            <div style="display:flex; justify-content:space-between; width:120px;">
              <span>Signatures:</span>
              <span>${sigs}/3 signed</span>
            </div>
            <div style="height:4px; background:var(--bg-gray-dark); border-radius:2px; overflow:hidden; width:120px;">
              <div style="width:${(sigs/3)*100}%; height:100%; background:var(--warning);"></div>
            </div>
          </div>
        `;
      }

      return `
        <tr>
          <td>
            <strong>${title}</strong>
            ${multisigHTML}
          </td>
          <td>$${r.amount.toLocaleString()}</td>
          <td><span class="status-badge ${statusClass}">${statusText}</span></td>
          <td>${txHTML}</td>
        </tr>
      `;
    }).join("");

    if (ngoReqs.length === 0) {
      disbursRows = `<tr><td colspan="4" class="empty-state-table">${isVi ? "Chưa gửi yêu cầu giải ngân nào." : "No disbursement requests found."}</td></tr>`;
    }

    // Supporter registry (List of donors who contributed to their campaigns)
    const myCampaignIds = campaigns.map(c => c.id);
    const myDonorsTxs = txs.filter(tx => myCampaignIds.includes(tx.campaignId));
    
    let donorRegistryRows = myDonorsTxs.map(tx => {
      const camp = campaigns.find(c => c.id === tx.campaignId);
      const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : tx.campaignId;
      const donorLabel = tx.donor === "Anonymous" ? (isVi ? "Ẩn danh" : "Anonymous") : tx.donorEmail;
      
      const thankAction = tx.donor !== "Anonymous" 
        ? `<button class="primary-btn" style="padding:4px 8px; font-size:0.7rem;" onclick="dashboard.openThanksModal('${tx.donorEmail}')"><i class="fas fa-paper-plane"></i> ${isVi ? "Gửi lời cảm ơn" : "Say Thanks"}</button>`
        : `<span style="color:var(--text-muted); font-style:italic; font-size:0.75rem;">Anonymous Supporter</span>`;

      return `
        <tr>
          <td><code>${tx.donor.slice(0,12)}...</code></td>
          <td>${donorLabel}</td>
          <td>${campTitle}</td>
          <td style="font-weight:600; color:var(--success);">$${tx.amountUSD.toLocaleString()}</td>
          <td>${thankAction}</td>
        </tr>
      `;
    }).join("");

    if (myDonorsTxs.length === 0) {
      donorRegistryRows = `<tr><td colspan="5" class="empty-state-table">${isVi ? "Chưa nhận được giao dịch ủng hộ nào." : "No donation transactions received yet."}</td></tr>`;
    }

    // Initialize Profile & KYC status details
    const profile = this.getNGOProfile(currentUser.email);
    let kycBadge = "";
    if (profile.kycStatus === "verified") {
      kycBadge = `<span class="compliance-stamp verified" style="font-size:0.75rem; padding:4px 8px; border-radius:10px;"><i class="fas fa-shield-check"></i> ${isVi ? "Tích xanh Verified NGO" : "Verified NGO"}</span>`;
    } else if (profile.kycStatus === "pending") {
      kycBadge = `<span class="compliance-stamp pending" style="font-size:0.75rem; padding:4px 8px; border-radius:10px; background:rgba(217,119,6,0.15); color:#d97706; border:1px solid #d97706;"><i class="fas fa-hourglass-half"></i> ${isVi ? "Chờ duyệt KYC" : "Pending KYC Approval"}</span>`;
    } else if (profile.kycStatus === "rejected") {
      kycBadge = `<span class="compliance-stamp rejected" style="font-size:0.75rem; padding:4px 8px; border-radius:10px; background:rgba(220,38,38,0.15); color:#dc2626; border:1px solid #dc2626;"><i class="fas fa-ban"></i> ${isVi ? "Bị từ chối KYC" : "KYC Rejected"}</span>`;
    } else {
      kycBadge = `<span class="compliance-stamp unverified" style="font-size:0.75rem; padding:4px 8px; border-radius:10px; background:rgba(100,116,139,0.15); color:#64748b; border:1px solid #64748b;"><i class="fas fa-question-circle"></i> ${isVi ? "Chưa xác minh KYC" : "KYC Unverified"}</span>`;
    }

    // Inline Profile & KYC HTML
    const kycHTML = `
      <div class="dash-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:8px; margin-bottom:12px;">
          <h3 class="dash-panel-title" style="margin:0;"><i class="fas fa-id-card"></i> ${isVi ? "Xác minh Danh tính & Hồ sơ" : "Profile & KYC Verification"}</h3>
          ${kycBadge}
        </div>
        <form id="ngo-profile-form" onsubmit="event.preventDefault(); dashboard.saveNGOProfile('${currentUser.email}', document.getElementById('ngo-profile-tax').value, document.getElementById('ngo-profile-address').value, document.getElementById('ngo-profile-web').value, document.getElementById('ngo-profile-contact').value)" style="display:flex; flex-direction:column; gap:8px; font-size:0.82rem;">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
            <div>
              <label style="font-weight:600; color:var(--text-muted); display:block; margin-bottom:4px;">TAX ID / LICENSE</label>
              <input type="text" id="ngo-profile-tax" value="${profile.taxId}" style="width:100%; padding:6px; border:1px solid var(--border-color); border-radius:3px;">
            </div>
            <div>
              <label style="font-weight:600; color:var(--text-muted); display:block; margin-bottom:4px;">CONTACT PHONE</label>
              <input type="text" id="ngo-profile-contact" value="${profile.contact}" style="width:100%; padding:6px; border:1px solid var(--border-color); border-radius:3px;">
            </div>
          </div>
          <div>
            <label style="font-weight:600; color:var(--text-muted); display:block; margin-bottom:4px;">OFFICE ADDRESS</label>
            <input type="text" id="ngo-profile-address" value="${profile.address}" style="width:100%; padding:6px; border:1px solid var(--border-color); border-radius:3px;">
          </div>
          <div>
            <label style="font-weight:600; color:var(--text-muted); display:block; margin-bottom:4px;">OFFICIAL WEBSITE</label>
            <input type="text" id="ngo-profile-web" value="${profile.website}" style="width:100%; padding:6px; border:1px solid var(--border-color); border-radius:3px;">
          </div>
          <div style="margin-top:5px;">
            <label style="font-weight:600; color:var(--text-muted); display:block; margin-bottom:4px;">KYC LEGAL DOCUMENT</label>
            <input type="file" style="width:100%; padding:5px; border:1px dashed var(--border-color); border-radius:3px; font-size:0.75rem;">
          </div>
          <div style="display:flex; gap:10px; margin-top:8px;">
            <button type="submit" class="primary-btn" style="flex:1; padding:6px 12px; font-size:0.75rem;"><i class="fas fa-save icon-margin"></i> ${isVi ? "Lưu hồ sơ" : "Save Profile"}</button>
            <button type="button" class="secondary-btn" onclick="dashboard.submitKYC('${currentUser.email}')" ${profile.kycStatus === 'pending' || profile.kycStatus === 'verified' ? 'disabled' : ''} style="flex:1; padding:6px 12px; font-size:0.75rem; border-color:var(--accent-gold); color:var(--primary); font-weight:600;">
              <i class="fas fa-cloud-upload-alt icon-margin"></i> ${isVi ? "Gửi KYC duyệt" : "Submit KYC"}
            </button>
          </div>
        </form>
      </div>
    `;

    // Build notifications feed
    const alerts = [];
    if (profile.kycStatus === "unverified") {
      alerts.push({ type: "info", textVi: "Tài khoản chưa được xác minh danh tính. Vui lòng gửi hồ sơ KYC để nhận tích xanh.", textEn: "Account is unverified. Please upload KYC documents to earn a verified status badge." });
    } else if (profile.kycStatus === "pending") {
      alerts.push({ type: "warning", textVi: "Hồ sơ KYC đang chờ kiểm toán viên xét duyệt. Vui lòng đợi trong vòng 24 giờ.", textEn: "KYC documents are pending auditor verification. Please await reviews within 24h." });
    } else if (profile.kycStatus === "verified") {
      alerts.push({ type: "success", textVi: "Chúc mừng! Tổ chức đã đạt tích xanh xác minh Verified NGO.", textEn: "Congratulations! Your NGO is fully verified and holds a trust badge." });
    } else if (profile.kycStatus === "rejected") {
      alerts.push({ type: "error", textVi: `Hồ sơ KYC bị từ chối. Lý do: ${profile.kycReason || 'Giấy phép không hợp lệ'}`, textEn: `KYC rejected. Reason: ${profile.kycReason || 'Invalid documents license'}` });
    }

    const recentDonations = myDonorsTxs.slice(0, 3);
    recentDonations.forEach(tx => {
      alerts.push({
        type: "donation",
        textVi: `Nhà tài trợ vừa chuyển $${tx.amountUSD} bằng ${tx.coin} vào chiến dịch.`,
        textEn: `Donor contributed $${tx.amountUSD} in ${tx.coin} to your campaign.`
      });
    });

    const pendingRequests = ngoReqs.filter(r => r.status === "pending");
    pendingRequests.forEach(r => {
      alerts.push({
        type: "warning",
        textVi: `Yêu cầu giải ngân $${r.amount} đang chờ Auditor và Admin đồng ký duyệt.`,
        textEn: `Disbursement request of $${r.amount} is awaiting multi-sig signatures.`
      });
    });

    const alertsHTML = alerts.map(a => {
      let icon = "fa-info-circle";
      let color = "var(--primary)";
      let bg = "rgba(0,102,204,0.05)";
      if (a.type === "warning") { icon = "fa-hourglass-half"; color = "#d97706"; bg = "rgba(217,119,6,0.05)"; }
      if (a.type === "success") { icon = "fa-check-circle"; color = "var(--success)"; bg = "rgba(16,185,129,0.05)"; }
      if (a.type === "error") { icon = "fa-ban"; color = "var(--danger)"; bg = "rgba(220,38,38,0.05)"; }
      if (a.type === "donation") { icon = "fa-heart"; color = "#e11d48"; bg = "rgba(225,29,72,0.05)"; }

      return `
        <div style="display:flex; align-items:flex-start; gap:10px; background:${bg}; border-left:3px solid ${color}; padding:8px 12px; border-radius:var(--radius-sm); font-size:0.8rem; margin-bottom: 6px;">
          <i class="fas ${icon}" style="color:${color}; margin-top:3px; font-size:0.9rem; flex-shrink:0;"></i>
          <span style="color:var(--text-dark); line-height:1.4;">${isVi ? a.textVi : a.textEn}</span>
        </div>
      `;
    }).join("");

    const alertsFeedHTML = `
      <div class="dash-panel" style="display:flex; flex-direction:column; gap:8px;">
        <h3 class="dash-panel-title" style="margin:0;"><i class="fas fa-bell"></i> ${isVi ? "Thông báo Hệ thống" : "System Notifications"}</h3>
        <div style="display:flex; flex-direction:column; gap:2px; max-height:190px; overflow-y:auto; padding-right:5px;">
          ${alertsHTML || `<p class="empty-state" style="margin:0;">${isVi ? "Không có thông báo mới." : "No new notifications."}</p>`}
        </div>
      </div>
    `;

    // SVG Cashflow chart plotting
    const totalInflow = myDonorsTxs.reduce((sum, tx) => sum + tx.amountUSD, 0);
    const totalOutflow = totalDisbursed;
    const svgChart = `
      <svg viewBox="0 0 500 150" style="width:100%; height:140px; background:var(--bg-light); border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:10px; box-sizing:border-box;">
        <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(0,0,0,0.04)" />
        <line x1="40" y1="60" x2="480" y2="60" stroke="rgba(0,0,0,0.04)" />
        <line x1="40" y1="100" x2="480" y2="100" stroke="rgba(0,0,0,0.04)" />
        <line x1="40" y1="130" x2="480" y2="130" stroke="rgba(0,0,0,0.1)" />
        
        <text x="5" y="24" fill="var(--text-muted)" font-size="7" font-family="Inter">$100k</text>
        <text x="5" y="64" fill="var(--text-muted)" font-size="7" font-family="Inter">$50k</text>
        <text x="5" y="104" fill="var(--text-muted)" font-size="7" font-family="Inter">$10k</text>
        <text x="5" y="134" fill="var(--text-muted)" font-size="7" font-family="Inter">$0</text>

        <path d="M 40 130 Q 150 110 260 80 T 480 30" fill="none" stroke="var(--success)" stroke-width="2.5" stroke-linecap="round" />
        <path d="M 40 130 Q 150 110 260 80 T 480 30 L 480 130 L 40 130 Z" fill="rgba(16, 185, 129, 0.06)" />

        <path d="M 40 130 L 150 130 L 260 120 L 480 95" fill="none" stroke="var(--accent-gold)" stroke-width="2" stroke-linecap="round" stroke-dasharray="4" />
        
        <circle cx="480" cy="30" r="3.5" fill="var(--success)" stroke="white" stroke-width="1" />
        <circle cx="480" cy="95" r="3.5" fill="var(--accent-gold)" stroke="white" stroke-width="1" />

        <text x="380" y="25" fill="var(--success)" font-size="8" font-weight="700" font-family="Inter">Inflow ($${totalInflow.toLocaleString()})</text>
        <text x="350" y="85" fill="var(--accent-gold)" font-size="8" font-weight="700" font-family="Inter">Outflow ($${totalOutflow.toLocaleString()})</text>
      </svg>
    `;

    // Overview Stats equivalents (Crypto conversions)
    const totalRaisedVND = totalRaised * 25000;
    const totalRaisedETH = totalRaised / 3000;
    const totalRaisedBTC = totalRaised / 60000;

    const campaignTabsHTML = `
      <div class="category-tabs" style="margin-bottom:15px; border-bottom:1px solid var(--border-color); padding-bottom:5px;">
        <button class="category-tab ${activeFilter === 'all' ? 'active' : ''}" onclick="dashboard.filterNGOCampaigns('all', this)">${isVi ? "Tất cả" : "All"}</button>
        <button class="category-tab ${activeFilter === 'active' ? 'active' : ''}" onclick="dashboard.filterNGOCampaigns('active', this)">${isVi ? "Đang chạy" : "Live & Public"}</button>
        <button class="category-tab ${activeFilter === 'paused' ? 'active' : ''}" onclick="dashboard.filterNGOCampaigns('paused', this)">${isVi ? "Tạm dừng" : "Paused"}</button>
        <button class="category-tab ${activeFilter === 'pending' ? 'active' : ''}" onclick="dashboard.filterNGOCampaigns('pending', this)">${isVi ? "Chờ duyệt" : "Awaiting KYC"}</button>
        <button class="category-tab ${activeFilter === 'completed' ? 'active' : ''}" onclick="dashboard.filterNGOCampaigns('completed', this)">${isVi ? "Đã kết thúc" : "Completed"}</button>
      </div>
    `;

    container.innerHTML = `
      <div class="dashboard-grid">
        <!-- Stats panel -->
        <div class="dash-panel full-width" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap: 15px;">
          <div>
            <h3 style="margin:0; font-family:var(--font-heading); color:var(--primary); font-size:1.3rem;">NGO Balance Accounting</h3>
            <p style="margin:0; font-size:0.85rem; color:var(--text-muted);">Manage your NGO's campaigns ledger and submit transparent expense disclosures.</p>
          </div>
          <div style="display:flex; gap:10px;">
            <button class="primary-btn" onclick="document.getElementById('campaign-modal').style.display='flex'">
              <i class="fas fa-plus"></i> ${isVi ? translations.vi.btnCreateCampaign : translations.en.btnCreateCampaign}
            </button>
            <button class="secondary-btn" onclick="dashboard.openDisburseModal()">
              <i class="fas fa-coins"></i> ${isVi ? translations.vi.ngoBtnDisburs : translations.en.ngoBtnDisburs}
            </button>
            <button class="secondary-btn" onclick="dashboard.openExpenseModal()">
              <i class="fas fa-file-contract"></i> ${isVi ? translations.vi.ngoBtnExpense : translations.en.ngoBtnExpense}
            </button>
          </div>
        </div>

        <!-- Overall Multi-Crypto Stats Exporter -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-chart-pie"></i> ${isVi ? "Thống kê Tài chính tổng quan" : "Overall Financial Statistics Summary"}</h3>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap:15px; margin-top:15px;">
            <div class="dash-stat-block" style="border-right: 1px solid var(--border-color); padding-right:15px;">
              <div class="number" style="font-size:1.35rem; color:var(--primary);">$${totalRaised.toLocaleString("en-US")}</div>
              <div class="label" style="font-size:0.75rem; text-transform:uppercase; margin-top:4px;">Total raised (USD)</div>
            </div>
            <div class="dash-stat-block" style="border-right: 1px solid var(--border-color); padding-right:15px;">
              <div class="number" style="font-size:1.25rem; color:var(--success);">${totalRaisedVND.toLocaleString()} ₫</div>
              <div class="label" style="font-size:0.75rem; text-transform:uppercase; margin-top:4px;">Equivalent (VND)</div>
            </div>
            <div class="dash-stat-block" style="border-right: 1px solid var(--border-color); padding-right:15px;">
              <div class="number" style="font-size:1.25rem; color:#627eea;">${totalRaisedETH.toFixed(2)} ETH</div>
              <div class="label" style="font-size:0.75rem; text-transform:uppercase; margin-top:4px;">Equivalent (ETH)</div>
            </div>
            <div class="dash-stat-block" style="border-right: 1px solid var(--border-color); padding-right:15px;">
              <div class="number" style="font-size:1.25rem; color:#f5a623;">${totalRaisedBTC.toFixed(3)} BTC</div>
              <div class="label" style="font-size:0.75rem; text-transform:uppercase; margin-top:4px;">Equivalent (BTC)</div>
            </div>
            <div class="dash-stat-block">
              <div class="number" style="font-size:1.25rem; color:#26a17b;">${totalRaised.toLocaleString()} USDT</div>
              <div class="label" style="font-size:0.75rem; text-transform:uppercase; margin-top:4px;">Equivalent (USDT)</div>
            </div>
          </div>
        </div>

        <!-- Cashflow SVG Chart -->
        <div class="dash-panel">
          <h3 class="dash-panel-title"><i class="fas fa-chart-line"></i> ${isVi ? "Biến động Dòng tiền quyên góp" : "Donation Cashflow Fluctuation"}</h3>
          <div style="margin-top:15px;">
            ${svgChart}
          </div>
        </div>

        <!-- Alerts feed -->
        ${alertsFeedHTML}

        <!-- Profile & KYC Card -->
        ${kycHTML}

        <!-- Coin Distribution Doughnut -->
        <div class="dash-panel">
          <h3 class="dash-panel-title"><i class="fas fa-coins"></i> Donations Breakdown</h3>
          <div class="chart-container" style="position: relative; height: 140px; margin-top:15px;">
            <canvas id="chart-coins-dist"></canvas>
          </div>
        </div>

        <!-- Campaigns Table with filter tabs -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-folder-open"></i> ${isVi ? translations.vi.ngoCampaignsTitle : translations.en.ngoCampaignsTitle}</h3>
          
          <div style="margin-top: 15px;">
            ${campaignTabsHTML}
          </div>

          <div class="table-container" style="margin-top: 10px; border: none;">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>${isVi ? "Tên chiến dịch" : "Campaign Name"}</th>
                  <th>${isVi ? "Trạng thái" : "Status"}</th>
                  <th>${isVi ? "Tiến độ (USD)" : "Progress (USD)"}</th>
                  <th>${isVi ? "Thông số chi tiết" : "Details"}</th>
                  <th>${isVi ? "Hành động" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                ${campRows}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Disbursement Logs (Withdrawals) -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-receipt"></i> ${isVi ? translations.vi.ngoDisbursTitle : translations.en.ngoDisbursTitle}</h3>
          <div class="table-container" style="margin-top: 15px; border: none;">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>${isVi ? "Chiến dịch" : "Campaign"}</th>
                  <th>${isVi ? "Số tiền" : "Amount"}</th>
                  <th>${isVi ? "Trạng thái" : "Verification Status"}</th>
                  <th>${isVi ? "Mã giao dịch" : "On-chain TxHash"}</th>
                </tr>
              </thead>
              <tbody>
                ${disbursRows}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Initialize Select fields on NGO Modals
    this.populateNGOSelectors(campaigns);

    // Redraw charts
    this.renderCharts(txs, isVi);
  }

  populateNGOSelectors(campaigns) {
    const dSelect = document.getElementById("ngo-disburse-camp-select");
    const eSelect = document.getElementById("ngo-expense-camp-select");
    if (!dSelect || !eSelect) return;

    const optionsHTML = campaigns.map(c => `
      <option value="${c.id}">${window.currentLang === "vi" ? c.titleVi : c.titleEn}</option>
    `).join("");

    dSelect.innerHTML = optionsHTML;
    eSelect.innerHTML = optionsHTML;
  }

  getNGOProfile(email) {
    const defaultProfile = {
      taxId: "0101234567",
      address: "123 Đường Lê Lợi, Q.1, TP. HCM",
      website: "https://bluecrossngo.org",
      contact: "0901234567",
      kycStatus: "unverified",
      kycReason: ""
    };
    const saved = localStorage.getItem("ngo_profile_" + email);
    return saved ? JSON.parse(saved) : defaultProfile;
  }

  saveNGOProfile(email, taxId, address, website, contact) {
    const profile = this.getNGOProfile(email);
    profile.taxId = taxId;
    profile.address = address;
    profile.website = website;
    profile.contact = contact;
    localStorage.setItem("ngo_profile_" + email, JSON.stringify(profile));
    this.logSystemEvent(`NGO updated profile for: ${email}`);
    alert(window.currentLang === "vi" ? "Đã lưu hồ sơ NGO thành công!" : "NGO profile updated successfully!");
    this.renderDashboard();
  }

  submitKYC(email) {
    const profile = this.getNGOProfile(email);
    profile.kycStatus = "pending";
    localStorage.setItem("ngo_profile_" + email, JSON.stringify(profile));
    this.logSystemEvent(`NGO submitted KYC documents for verification: ${email}`);
    alert(window.currentLang === "vi" ? "Đã gửi hồ sơ KYC thành công! Đang chờ Auditor kiểm duyệt." : "KYC documents submitted successfully! Awaiting auditor approval.");
    this.renderDashboard();
  }

  filterNGOCampaigns(status, btn) {
    this.activeNgoFilter = status;
    const tabs = btn.parentNode.querySelectorAll(".category-tab");
    tabs.forEach(t => t.classList.remove("active"));
    btn.classList.add("active");
    this.renderDashboard();
  }

  addProgressUpdate(campId) {
    const isVi = window.currentLang === "vi";
    const updateText = prompt(isVi ? "Nhập thông tin cập nhật tiến độ chiến dịch:" : "Enter campaign progress update:");
    if (!updateText || !updateText.trim()) return;

    const campaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
    const camp = campaigns.find(c => c.id === campId);
    if (camp) {
      if (!camp.updates) camp.updates = [];
      camp.updates.push({
        date: new Date().toISOString().split('T')[0],
        text: updateText.trim()
      });
      localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
      window.campaigns = campaigns;
      
      this.logSystemEvent(`NGO published progress update for campaign ${campId}: "${updateText.trim()}"`);
      alert(isVi ? "Đã cập nhật tiến độ chiến dịch thành công!" : "Progress update published successfully!");
      this.renderDashboard();
    }
  }

  openDisburseModal() {
    const modal = document.getElementById("ngo-disburse-modal");
    if (modal) modal.style.display = "flex";
  }

  openExpenseModal() {
    const modal = document.getElementById("ngo-expense-modal");
    if (modal) modal.style.display = "flex";
  }

  openThanksModal(email) {
    const modal = document.getElementById("ngo-thanks-modal");
    const recipientInput = document.getElementById("ngo-thanks-recipient");
    if (modal && recipientInput) {
      recipientInput.value = email;
      modal.style.display = "flex";
    }
  }

  toggleCampaignPause(campId) {
    const campaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
    const camp = campaigns.find(c => c.id === campId);
    if (camp) {
      const isVi = window.currentLang === "vi";
      camp.status = camp.status === "paused" ? "active" : "paused";
      localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
      window.campaigns = campaigns;
      
      this.logSystemEvent(`NGO toggled pause for campaign ${campId}. Status: ${camp.status}`);
      window.dispatchEvent(new CustomEvent("campaignsUpdated"));
      this.renderDashboard();
      alert(isVi ? "Đã cập nhật trạng thái hoạt động của chiến dịch!" : "Campaign status toggled successfully!");
    }
  }

  terminateCampaign(campId) {
    const isVi = window.currentLang === "vi";
    if (!confirm(isVi ? "Bạn có chắc chắn muốn kết thúc chiến dịch này? Hành động này sẽ khóa quyên góp mới." : "Are you sure you want to end this campaign? This will block new donations.")) return;
    
    const campaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
    const camp = campaigns.find(c => c.id === campId);
    if (camp) {
      camp.status = "completed";
      localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
      window.campaigns = campaigns;
      
      this.logSystemEvent(`NGO completed campaign ${campId}`);
      window.dispatchEvent(new CustomEvent("campaignsUpdated"));
      this.renderDashboard();
      alert(isVi ? "Chiến dịch đã kết thúc thành công!" : "Campaign ended successfully!");
    }
  }

  resubmitCampaign(campId) {
    const isVi = window.currentLang === "vi";
    const campaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
    const idx = campaigns.findIndex(c => c.id === campId);
    if (idx !== -1) {
      campaigns[idx].status = "pending";
      delete campaigns[idx].rejectionReason;
      localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
      window.campaigns = campaigns;
      this.logSystemEvent(`NGO resubmitted campaign ${campId} for auditing.`);
      window.dispatchEvent(new CustomEvent("campaignsUpdated"));
      this.renderDashboard();
      alert(isVi ? "Đã gửi yêu cầu duyệt lại chiến dịch!" : "Campaign resubmitted for auditing!");
    }
  }

  resetSystemData() {
    const isVi = window.currentLang === "vi";
    if (!confirm(isVi ? "Bạn có chắc chắn muốn xóa toàn bộ dữ liệu LocalStorage và khôi phục về trạng thái ban đầu?" : "Are you sure you want to delete all LocalStorage data and restore factory settings?")) return;
    
    localStorage.clear();
    alert(isVi ? "Đã xóa dữ liệu thành công! Trang web sẽ tự động tải lại." : "Database reset successfully! The page will now reload.");
    window.location.reload();
  }

  // AUDITOR DASHBOARD RENDERER
  renderAuditorDashboard(container, isVi) {
    const campaigns = window.campaigns || window.defaultCampaigns;
    const pendingCamps = campaigns.filter(c => c.status === "pending");
    
    const requests = JSON.parse(localStorage.getItem("chainhope_disbursements") || "[]");
    const pendingReqs = requests.filter(r => r.status === "pending");

    // Pending NGO KYC Profiles lookup
    const users = JSON.parse(localStorage.getItem("chainhope_users") || "[]");
    const pendingNGOs = users.filter(u => {
      if (u.role !== "ngo") return false;
      const profile = this.getNGOProfile(u.email);
      return profile.kycStatus === "pending";
    });

    let kycRows = pendingNGOs.map(u => {
      const profile = this.getNGOProfile(u.email);
      return `
        <tr>
          <td><strong>${this.escapeHTML(u.name)}</strong></td>
          <td>${u.email}</td>
          <td><code>${profile.taxId}</code></td>
          <td><a href="#" onclick="alert('${isVi ? "Đang tải tài liệu pháp lý của NGO..." : "Loading NGO legal registration documents..."}'); return false;" style="color:var(--primary); font-weight:600;"><i class="fas fa-file-pdf"></i> View KYC License</a></td>
          <td>
            <button class="primary-btn" style="padding:4px 8px; font-size:0.75rem;" onclick="dashboard.verifyNGO('${u.email}', 'approve')">
              <i class="fas fa-check"></i> Approve
            </button>
            <button class="secondary-btn" style="padding:4px 8px; font-size:0.75rem; border-color:var(--danger); color:var(--danger);" onclick="dashboard.verifyNGO('${u.email}', 'reject')">
              <i class="fas fa-times"></i> Reject
            </button>
          </td>
        </tr>
      `;
    }).join("");

    if (pendingNGOs.length === 0) {
      kycRows = `<tr><td colspan="5" class="empty-state-table">${isVi ? "Không có hồ sơ KYC nào đang chờ duyệt." : "No pending NGO KYC profiles to review."}</td></tr>`;
    }

    // Pending campaigns rendering
    let campRows = pendingCamps.map(c => {
      return `
        <tr>
          <td><strong>${isVi ? c.titleVi : c.titleEn}</strong></td>
          <td>${isVi ? c.charityVi : c.charityEn}</td>
          <td>$${c.targetUSD.toLocaleString()}</td>
          <td>
            <div style="display:flex; align-items:center; gap:5px; font-size:0.75rem; color:var(--success);">
              <span class="status-dot"></span> Verified KYC & Legal Documents
            </div>
          </td>
          <td>
            <button class="primary-btn" style="padding:5px 10px; font-size:0.75rem;" onclick="dashboard.auditCampaign('${c.id}', 'approve')">
              <i class="fas fa-check"></i> ${isVi ? "Phê duyệt" : "Approve"}
            </button>
            <button class="secondary-btn" style="padding:5px 10px; font-size:0.75rem; border-color:var(--danger); color:var(--danger);" onclick="dashboard.openRejectModal('${c.id}')">
              <i class="fas fa-times"></i> ${isVi ? "Từ chối" : "Reject"}
            </button>
          </td>
        </tr>
      `;
    }).join("");

    if (pendingCamps.length === 0) {
      campRows = `<tr><td colspan="5" class="empty-state-table">${isVi ? "Không có chiến dịch nào đang chờ kiểm duyệt." : "No pending campaigns awaiting verification."}</td></tr>`;
    }

    // Pending disbursements with Reconciliation Math check
    let disbursRows = pendingReqs.map(r => {
      const camp = campaigns.find(c => c.id === r.campaignId);
      const title = camp ? (isVi ? camp.titleVi : camp.titleEn) : r.campaignId;
      const ngoName = camp ? (isVi ? camp.charityVi : camp.charityEn) : "NGO Union";
      
      // Calculate total invoices uploaded for this campaign
      const totalInvoices = camp && camp.expenseProofs 
        ? camp.expenseProofs.reduce((sum, p) => sum + p.amount, 0)
        : 0;

      const isMatch = totalInvoices >= r.amount;
      const matchBadge = isMatch 
        ? `<span class="status-badge statusConfirmed" style="font-size:0.72rem;"><i class="fas fa-check-circle"></i> ${isVi ? "Khớp hóa đơn" : "Matching Invoices"}</span>`
        : `<span class="status-badge statusFailed" style="font-size:0.72rem;"><i class="fas fa-warning"></i> Discrepancy (Missing $${(r.amount - totalInvoices).toLocaleString()})</span>`;

      return `
        <tr>
          <td>
            <strong>${title}</strong><br>
            <span style="font-size:0.72rem; color:var(--text-muted);">NGO: ${ngoName}</span>
          </td>
          <td style="font-weight:600; color:var(--primary); font-size:0.95rem;">$${r.amount.toLocaleString()}</td>
          <td style="font-weight:600; color:var(--success); font-size:0.95rem;">$${totalInvoices.toLocaleString()}</td>
          <td>${matchBadge}</td>
          <td style="max-width:180px; font-size:0.78rem; opacity:0.85;">${r.purpose}</td>
          <td>
            <button class="primary-btn" style="padding:5px 10px; font-size:0.75rem;" onclick="dashboard.auditDisbursement('${r.id}', 'approve')">
              <i class="fas fa-signature"></i> ${isVi ? "Ký duyệt (Multisig)" : "Approve (Sign)"}
            </button>
            <button class="secondary-btn" style="padding:5px 10px; font-size:0.75rem; border-color:var(--danger); color:var(--danger);" onclick="dashboard.auditDisbursement('${r.id}', 'reject')">
              <i class="fas fa-times"></i> ${isVi ? "Từ chối" : "Reject"}
            </button>
          </td>
        </tr>
      `;
    }).join("");

    if (pendingReqs.length === 0) {
      disbursRows = `<tr><td colspan="6" class="empty-state-table">${isVi ? "Không có yêu cầu giải ngân nào cần duyệt." : "No pending disbursement requests found."}</td></tr>`;
    }

    // Active campaigns listing for warnings/flags
    const activeCamps = campaigns.filter(c => c.status === "active");
    let activeCampAuditRows = activeCamps.map(c => {
      return `
        <tr>
          <td><strong>${isVi ? c.titleVi : c.titleEn}</strong></td>
          <td>${isVi ? c.charityVi : c.charityEn}</td>
          <td style="font-weight:600; color:var(--success);">$${c.raisedUSD.toLocaleString()}</td>
          <td>
            <button class="secondary-btn" style="padding:4px 8px; font-size:0.75rem; color:var(--warning); border-color:var(--warning);" onclick="dashboard.flagCampaign('${c.id}')">
              <i class="fas fa-flag"></i> ${isVi ? "Gắn cờ cảnh báo" : "Flag / Suspend"}
            </button>
          </td>
        </tr>
      `;
    }).join("");

    if (activeCamps.length === 0) {
      activeCampAuditRows = `<tr><td colspan="4" class="empty-state-table">${isVi ? "Không có chiến dịch hoạt động." : "No active campaigns found."}</td></tr>`;
    }

    container.innerHTML = `
      <div class="dashboard-grid">
        <!-- Stats summary -->
        <div class="dash-panel">
          <h3 class="dash-panel-title"><i class="fas fa-glasses"></i> Auditor Compliance Index</h3>
          <div class="dash-stats-row" style="margin-top:15px;">
            <div class="dash-stat-block">
              <div class="number">${pendingCamps.length}</div>
              <div class="label">Pending Campaigns</div>
            </div>
            <div class="dash-stat-block">
              <div class="number" style="color:var(--accent-gold);">${pendingReqs.length}</div>
              <div class="label">Pending Review</div>
            </div>
          </div>
        </div>

        <!-- Compliance guidelines card -->
        <div class="dash-panel">
          <h3 class="dash-panel-title"><i class="fas fa-certificate"></i> Legal KYC verification desk</h3>
          <div style="font-size:0.8rem; line-height:1.6; color:var(--text-muted); margin-top:10px;">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:5px;">
              <i class="fas fa-shield-halved" style="color:var(--success); font-size:1.1rem;"></i>
              <span><strong>Legal Entity Verified</strong> (Verified Registration & Tax License)</span>
            </div>
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:5px;">
              <i class="fas fa-building-ngo" style="color:var(--success); font-size:1.1rem;"></i>
              <span><strong>Audited NGO Financials</strong> (Passed baseline capital flow audits)</span>
            </div>
            <div style="display:flex; align-items:center; gap:10px;">
              <i class="fas fa-id-card" style="color:var(--success); font-size:1.1rem;"></i>
              <span><strong>Founding Board Identity Checks</strong> (KYC completed)</span>
            </div>
          </div>
        </div>

        <!-- NGO KYC Verification Requests Queue -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-id-card"></i> NGO KYC Verification Requests</h3>
          <div class="table-container" style="margin-top:15px; border:none;">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>NGO Name</th>
                  <th>NGO Email</th>
                  <th>Tax ID / License</th>
                  <th>Verification Papers</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${kycRows}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Pending Campaigns Table -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-file-signature"></i> ${isVi ? translations.vi.auditCampaignsTitle : translations.en.auditCampaignsTitle}</h3>
          <div class="table-container" style="margin-top:15px; border:none;">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>Campaign Name</th>
                  <th>NGO Organization</th>
                  <th>Target Budget</th>
                  <th>Legal Compliance Checklist</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${campRows}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Financial Reconciliation Desk -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-magnifying-glass-dollar"></i> ${isVi ? "Bàn Đối Soát Tài Chính (Reconciliation Desk)" : "Financial Audit & Invoices Reconciliation Desk"}</h3>
          <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:12px;">${isVi ? "Tự động đối chiếu số tiền NGO yêu cầu rút với tổng số hóa đơn minh chứng chi tiêu thực tế đã tải lên mạng." : "Automatic side-by-side reconciliation checking NGO requested disbursement value vs. total uploaded invoices proofs."}</p>
          <div class="table-container" style="border:none;">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>Campaign Name</th>
                  <th>Disbursement request</th>
                  <th>Uploaded Invoices value</th>
                  <th>Ledger Matching Status</th>
                  <th>Purpose</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${disbursRows}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Compliance & Warnings Desk -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-triangle-exclamation"></i> ${isVi ? "Giám sát & Quản lý Vi phạm" : "Auditing Warning desk / Suspicious Capital Flows"}</h3>
          <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:10px;">${isVi ? "Gắn cờ cảnh báo hoặc khóa tạm thời các dự án có dấu hiệu gian lận tài chính hoặc hóa đơn bất thường." : "Flag campaigns or restrict operations if questionable flow discrepancies are observed."}</p>
          <div class="table-container" style="border:none;">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>Campaign Name</th>
                  <th>NGO</th>
                  <th>Total Raised</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${activeCampAuditRows}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Community Dispute & Fraud Reports Desk -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-gavel"></i> Community Dispute & Fraud Reports</h3>
          <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:10px;">Review reports submitted by community members regarding suspicious campaign activities.</p>
          <div class="table-container" style="border:none;">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>Campaign Name</th>
                  <th>Reporter Wallet</th>
                  <th>Dispute Reason / Details</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Khắc phục hậu quả bão Yagi</strong></td>
                  <td><code>0x8F21...7C</code></td>
                  <td>Mục chi tiêu áo phao giá quá cao ($30/cái) so với thị trường</td>
                  <td><span class="status-badge statusPending">Awaiting Investigation</span></td>
                  <td>
                    <button class="secondary-btn" style="padding:4px 8px; font-size:0.75rem; color:var(--danger); border-color:var(--danger);" onclick="dashboard.flagCampaign('yagi-relief')">
                      <i class="fas fa-ban"></i> Freeze Campaign
                    </button>
                  </td>
                </tr>
                <tr>
                  <td><strong>Lương thực xuồng hơi bão lũ</strong></td>
                  <td><code>0x3A21...1B</code></td>
                  <td>Chưa thấy cập nhật hình ảnh xuồng máy đi thực địa chi tiết</td>
                  <td><span class="status-badge statusPending">Awaiting Investigation</span></td>
                  <td>
                    <button class="secondary-btn" style="padding:4px 8px; font-size:0.75rem; color:var(--danger); border-color:var(--danger);" onclick="dashboard.flagCampaign('vietnam-flood-relief')">
                      <i class="fas fa-ban"></i> Freeze Campaign
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  auditCampaign(campId, action) {
    const user = window.auth.getCurrentUser();
    if (!user || user.role !== "auditor") {
      alert("Error: Unauthorized! Only auditors can perform auditing actions.");
      return;
    }
    const campaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
    const idx = campaigns.findIndex(c => c.id === campId);
    if (idx !== -1) {
      if (action === "approve") {
        const blacklist = JSON.parse(localStorage.getItem("chainhope_blacklist") || "[]");
        const wallet = campaigns[idx].walletAddress || "";
        if (blacklist.includes(wallet.toLowerCase())) {
          alert(window.currentLang === "vi" 
            ? "Lỗi: Địa chỉ ví nhận tiền của chiến dịch nằm trong Danh sách đen (Blacklist)! Không thể duyệt." 
            : "Error: The receiving wallet address is in the Blacklist! Cannot approve.");
          return;
        }
        campaigns[idx].status = "active";
        this.logSystemEvent(`Auditor approved campaign ${campId}`);
        localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
        window.campaigns = campaigns;
        window.dispatchEvent(new CustomEvent("campaignsUpdated"));
        this.renderDashboard();
        alert(window.currentLang === "vi" ? "Chiến dịch đã được duyệt thành công!" : "Campaign approved successfully!");
      }
    }
  }

  openRejectModal(campId) {
    const user = window.auth.getCurrentUser();
    if (!user || user.role !== "auditor") {
      alert("Error: Unauthorized! Only auditors can perform auditing actions.");
      return;
    }
    const modal = document.getElementById("auditor-reject-modal");
    const inputId = document.getElementById("auditor-reject-camp-id");
    if (modal && inputId) {
      inputId.value = campId;
      modal.style.display = "flex";
    }
  }

  auditDisbursement(reqId, action) {
    const user = window.auth.getCurrentUser();
    if (!user || (user.role !== "auditor" && user.role !== "admin")) {
      alert("Error: Unauthorized! Only auditors or admins can perform auditing actions.");
      return;
    }
    const requests = JSON.parse(localStorage.getItem("chainhope_disbursements") || "[]");
    const req = requests.find(r => r.id === reqId);
    if (req) {
      if (action === "approve") {
        if (!req.signatures) req.signatures = 1;
        
        if (user.role === "auditor" && req.signatures === 1) {
          req.signatures = 2;
          this.logSystemEvent(`Auditor signed disbursement request ${reqId}. (2/3 signatures)`);
          alert(window.currentLang === "vi" 
            ? "Đã ký duyệt giải ngân thành công (2/3 chữ ký)! Đang chờ Admin đồng ký và giải ngân." 
            : "Successfully signed disbursement request (2/3 signatures)! Awaiting Admin signature to release funds.");
        } else if (user.role === "admin" && req.signatures === 2) {
          req.signatures = 3;
          req.status = "approved";
          
          // Generate simulated on-chain transaction hash
          const hash = "0x" + Array.from({length: 64}, () => Math.floor(Math.random()*16).toString(16)).join("");
          req.txHash = hash;

          // Register transaction in simulated blockchain explorer ledger!
          window.explorer.addTransaction(
            "ChainHope Vault Contract", 
            req.campaignId, 
            req.campaignId, 
            "USDT", 
            req.amount, 
            req.amount,
            null,
            `Disbursed: ${req.amount} USD`
          );
          
          // Update the added transaction with special attributes
          const allTxs = window.explorer.getAll();
          const createdTx = allTxs[0]; // since addTransaction prepends
          if (createdTx) {
            createdTx.txHash = hash;
            createdTx.donorEmail = "multisig-contract@chainhope.org";
            createdTx.status = "allocated";
            window.explorer.saveToStorage();
          }
          
          this.logSystemEvent(`Admin signed and released disbursement request ${reqId}. (3/3 signatures). TxHash: ${hash.slice(0, 15)}...`);
          alert(window.currentLang === "vi" 
            ? "Đã ký duyệt giải ngân (3/3 chữ ký) thành công! Tiền đã được tự động chuyển on-chain." 
            : "Successfully signed and released disbursement request (3/3 signatures)! Funds released on-chain.");
        } else {
          alert(window.currentLang === "vi" 
            ? "Bạn đã ký duyệt yêu cầu này rồi hoặc yêu cầu không đúng luồng ký!" 
            : "You have already signed this request or the request is not in the correct sign order.");
          return;
        }
      } else {
        req.status = "rejected";
        this.logSystemEvent(`${user.role} rejected disbursement request ${reqId}`);
        alert(window.currentLang === "vi" ? "Đã từ chối yêu cầu giải ngân!" : "Disbursement request rejected!");
      }
      localStorage.setItem("chainhope_disbursements", JSON.stringify(requests));
      
      window.dispatchEvent(new CustomEvent("ledgerUpdated"));
      this.renderDashboard();
    }
  }

  verifyNGO(email, action) {
    const isVi = window.currentLang === "vi";
    const profile = this.getNGOProfile(email);
    if (action === "approve") {
      profile.kycStatus = "verified";
      localStorage.setItem("ngo_profile_" + email, JSON.stringify(profile));
      this.logSystemEvent(`Auditor approved KYC profile for NGO: ${email}`);
      alert(isVi ? "Đã phê duyệt KYC thành công! NGO đã được tích xanh." : "NGO KYC approved successfully! Verified badge granted.");
    } else {
      const reason = prompt(isVi ? "Nhập lý do từ chối KYC:" : "Enter KYC rejection reason:");
      if (reason === null) return;
      profile.kycStatus = "rejected";
      profile.kycReason = reason || "Invalid legal documents";
      localStorage.setItem("ngo_profile_" + email, JSON.stringify(profile));
      this.logSystemEvent(`Auditor rejected KYC profile for NGO: ${email}. Reason: ${reason}`);
      alert(isVi ? "Đã từ chối KYC của NGO." : "NGO KYC rejected.");
    }
    this.renderDashboard();
  }

  flagCampaign(campId) {
    const user = window.auth.getCurrentUser();
    if (!user || user.role !== "auditor") {
      alert("Error: Unauthorized! Only auditors can perform auditing actions.");
      return;
    }
    const isVi = window.currentLang === "vi";
    const reason = prompt(isVi ? "Nhập lý do gắn cờ cảnh báo chiến dịch này:" : "Enter reason to flag this campaign:");
    if (!reason) return;
    
    const campaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
    const camp = campaigns.find(c => c.id === campId);
    if (camp) {
      camp.status = "flagged";
      camp.flaggedReason = reason;
      localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
      window.campaigns = campaigns;
      
      this.logSystemEvent(`Auditor flagged campaign ${campId} as suspicious. Reason: ${reason}`);
      window.dispatchEvent(new CustomEvent("campaignsUpdated"));
      this.renderDashboard();
      alert(isVi ? "Đã gắn cờ cảnh báo chiến dịch thành công!" : "Campaign flagged successfully!");
    }
  }

  // ADMIN DASHBOARD RENDERER
  renderAdminDashboard(container, isVi) {
    // Configurations
    const fee = localStorage.getItem("chainhope_platform_fee") || "1.0";
    const blacklist = JSON.parse(localStorage.getItem("chainhope_blacklist") || "[]");
    const activeChains = JSON.parse(localStorage.getItem("chainhope_active_chains") || "[]");
    
    // Logs
    const logs = JSON.parse(localStorage.getItem("chainhope_node_logs") || "[]");
    const logHTML = logs.map(l => {
      let cssClass = "";
      if (l.includes("WARN")) cssClass = "warn";
      if (l.includes("ERR")) cssClass = "error";
      return `<div class="log-entry ${cssClass}">${l}</div>`;
    }).reverse().join("");

    // Blacklist table rows
    let blacklistRows = blacklist.map(addr => {
      return `
        <tr>
          <td><code style="font-family:monospace; color:var(--danger);">${addr}</code></td>
          <td>
            <button class="secondary-btn" style="padding:4px 8px; font-size:0.75rem;" onclick="dashboard.unsuspendWallet('${addr}')">
              <i class="fas fa-trash-alt"></i> ${isVi ? "Kích hoạt lại" : "Unsuspend"}
            </button>
          </td>
        </tr>
      `;
    }).join("");

    if (blacklist.length === 0) {
      blacklistRows = `<tr><td colspan="2" class="empty-state-table">${isVi ? "Danh sách đen rỗng." : "Blacklist is empty."}</td></tr>`;
    }

    // Interactive user directory mapping
    const users = JSON.parse(localStorage.getItem("chainhope_users") || "[]");
    let userRows = users.map(u => {
      const isBlocked = blacklist.includes(u.wallet.toLowerCase());
      const blockActionText = isBlocked ? (isVi ? "Mở khóa" : "Unblock") : (isVi ? "Khóa ví" : "Suspend Wallet");
      const blockActionBtn = `
        <button class="secondary-btn" style="padding:4px 8px; font-size:0.72rem; color:${isBlocked ? 'var(--success)' : 'var(--danger)'}; border-color:${isBlocked ? 'var(--success)' : 'var(--danger)'};" onclick="dashboard.toggleUserStatus('${u.wallet}')">
          <i class="fas ${isBlocked ? 'fa-unlock' : 'fa-ban'}"></i> ${blockActionText}
        </button>
      `;

      return `
        <tr>
          <td><strong>${u.name}</strong></td>
          <td>${u.email}</td>
          <td><code style="font-family:monospace; font-size:0.8rem;">${u.wallet.slice(0,10)}...</code></td>
          <td>
            <select style="padding:4px; font-size:0.75rem; border-radius:3px; border:1px solid var(--border-color);" onchange="dashboard.changeUserRole('${u.email}', this.value)">
              <option value="donor" ${u.role === 'donor' ? 'selected' : ''}>Donor</option>
              <option value="ngo" ${u.role === 'ngo' ? 'selected' : ''}>NGO</option>
              <option value="auditor" ${u.role === 'auditor' ? 'selected' : ''}>Auditor</option>
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
            </select>
          </td>
          <td><span class="status-badge ${isBlocked ? 'statusFailed' : 'statusConfirmed'}">${isBlocked ? (isVi ? 'Đang bị khóa' : 'Suspended') : (isVi ? 'Đang hoạt động' : 'Active')}</span></td>
          <td>${blockActionBtn}</td>
        </tr>
      `;
    }).join("");

    const adminSigsPending = requests.filter(r => r.status === "pending" && r.signatures === 2);
    let adminSigRows = adminSigsPending.map(r => {
      const camp = campaigns.find(c => c.id === r.campaignId);
      const title = camp ? (isVi ? camp.titleVi : camp.titleEn) : r.campaignId;
      return `
        <tr>
          <td><strong>${title}</strong></td>
          <td style="font-weight:600; color:var(--primary); font-size:0.95rem;">$${r.amount.toLocaleString()}</td>
          <td><span class="status-badge statusPending">2/3 Signed (Awaiting Admin)</span></td>
          <td style="max-width:180px; font-size:0.78rem; opacity:0.85;">${r.purpose}</td>
          <td>
            <button class="primary-btn" style="padding:5px 10px; font-size:0.75rem; background-color: var(--success);" onclick="dashboard.auditDisbursement('${r.id}', 'approve')">
              <i class="fas fa-signature"></i> Sign & Release (3/3)
            </button>
          </td>
        </tr>
      `;
    }).join("");

    if (adminSigsPending.length === 0) {
      adminSigRows = `<tr><td colspan="5" class="empty-state-table">${isVi ? "Không có yêu cầu giải ngân nào cần đồng ký." : "No pending disbursements awaiting final release."}</td></tr>`;
    }

    container.innerHTML = `
      <div class="dashboard-grid">
        <!-- Configurations -->
        <div class="dash-panel">
          <h3 class="dash-panel-title"><i class="fas fa-sliders-h"></i> ${isVi ? translations.vi.adminConfigTitle : translations.en.adminConfigTitle}</h3>
          
          <form id="admin-config-form" style="display:flex; flex-direction:column; gap:15px; margin-top:15px;">
            <div class="widget-form-group">
              <label for="admin-fee-slider">${isVi ? translations.vi.adminPlatformFee : translations.en.adminPlatformFee}: <strong id="admin-fee-val">${fee}%</strong></label>
              <input type="range" id="admin-fee-slider" min="0" max="5" step="0.1" value="${fee}" style="width:100%;">
            </div>

            <div class="widget-form-group">
              <label for="admin-rate-source">Exchange Rate Oracle Source</label>
              <select id="admin-rate-source" style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); font-family:var(--font-body); font-size:0.85rem; font-weight:500;">
                <option value="chainlink" selected>Chainlink Price Feed Oracle (Secure)</option>
                <option value="coingecko">CoinGecko API (REST Feed)</option>
                <option value="binance">Binance Spot Oracle (Low Latency)</option>
              </select>
            </div>

            <div class="widget-form-group">
              <label for="admin-sc-address">ChainHope Smart Contract Address</label>
              <input type="text" id="admin-sc-address" value="0x789A56Cd9032B7bb84BebD6e59B4B27C17aCc789" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); font-family:monospace; font-size:0.8rem;">
            </div>

            <div style="display:grid; grid-template-columns: 2fr 1fr; gap:10px;">
              <div>
                <label style="font-weight:600; color:var(--text-muted); display:block; margin-bottom:4px; font-size:0.75rem;">USDT CONTRACT ADDRESS</label>
                <input type="text" value="0xdAC17F958D2ee523a2206206994597C13D831ec7" style="padding:6px; font-size:0.75rem; font-family:monospace; width:100%; border: 1px solid var(--border-color); border-radius:3px;">
              </div>
              <div>
                <label style="font-weight:600; color:var(--text-muted); display:block; margin-bottom:4px; font-size:0.75rem;">DECIMALS</label>
                <input type="number" value="6" style="padding:6px; font-size:0.75rem; width:100%; border: 1px solid var(--border-color); border-radius:3px;">
              </div>
            </div>
            
            <div class="widget-form-group">
              <label>Supported Blockchain Networks</label>
              <div style="display:flex; gap:15px; flex-wrap:wrap; margin-top:8px;">
                ${["ETH", "Polygon", "BSC", "Arbitrum", "Solana"].map(chain => {
                  const checked = activeChains.includes(chain) ? "checked" : "";
                  return `
                    <label style="display:flex; align-items:center; gap:5px; font-weight:600; font-size:0.85rem; cursor:pointer;">
                      <input type="checkbox" name="active-chain" value="${chain}" ${checked}> ${chain}
                    </label>
                  `;
                }).join("")}
              </div>
            </div>

            <button type="submit" class="primary-btn" style="width:100%; margin-top:10px;">
              <i class="fas fa-save icon-margin"></i> ${isVi ? translations.vi.adminBtnSaveConfig : translations.en.adminBtnSaveConfig}
            </button>
          </form>
        </div>

        <!-- Node metrics -->
        <div class="dash-panel">
          <h3 class="dash-panel-title"><i class="fas fa-tachometer-alt"></i> ${isVi ? translations.vi.adminNodeStats : translations.en.adminNodeStats}</h3>
          <div class="node-stats-grid" style="grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top:15px;">
            <div class="node-stat-card">
              <div class="val" id="node-block-height">#${(189452 + logs.length).toLocaleString()}</div>
              <div class="lbl">Block Height</div>
            </div>
            <div class="node-stat-card">
              <div class="val" style="color:var(--accent-gold);">32 Gwei</div>
              <div class="lbl">Gas Price</div>
            </div>
            <div class="node-stat-card">
              <div class="val" style="color:#a03cff;">10.4 Tx/s</div>
              <div class="lbl">Throughput</div>
            </div>
            <div class="node-stat-card">
              <div class="val" style="color:var(--success); font-size:1.1rem;"><span class="status-dot"></span>Online</div>
              <div class="lbl">Node Status</div>
            </div>
            <div class="node-stat-card" style="grid-column: span 2;">
              <div class="val" style="color:#00a3ff; font-size:0.95rem; font-family:monospace;">ETH: 12ms | Polygon: 18ms | Solana: 24ms</div>
              <div class="lbl">Simulated RPC Node Latencies</div>
            </div>
          </div>
        </div>

        <!-- Stuck Transaction Rescanner -->
        <div class="dash-panel">
          <h3 class="dash-panel-title"><i class="fas fa-arrows-rotate"></i> Stuck Transaction Rescanner</h3>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-top:10px; margin-bottom:12px;">Rescan stuck, pending, or failed transactions hashes to sync ledger state.</p>
          <form onsubmit="event.preventDefault(); dashboard.rescanStuckTx(document.getElementById('admin-rescan-hash').value)" style="display:flex; flex-direction:column; gap:8px;">
            <input type="text" id="admin-rescan-hash" placeholder="Enter TxHash (0x...)" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); font-family:monospace; font-size:0.8rem;">
            <button type="submit" class="primary-btn" style="padding:10px; font-size:0.8rem;"><i class="fas fa-search"></i> Rescan & Sync TxHash</button>
          </form>
        </div>

        <!-- Dangerous Operations Reset -->
        <div class="dash-panel">
          <h3 class="dash-panel-title" style="color: var(--danger);"><i class="fas fa-trash-can"></i> Dangerous Operations</h3>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-top:10px; margin-bottom:12px;">Reset all LocalStorage states to the original factory default data.</p>
          <button onclick="dashboard.resetSystemData()" class="primary-btn" style="background-color: var(--danger); border-color: var(--danger); width: 100%;">
            <i class="fas fa-undo"></i> Reset Database / Khôi phục mặc định
          </button>
        </div>

        <!-- Admin Awaiting Multisig Releases -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-signature"></i> Admin Multisig Approval & Release Desk</h3>
          <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:12px;">Final release desk (3/3 signature) for verified disbursements approved by NGO (1/3) and Auditor (2/3).</p>
          <div class="table-container" style="border:none;">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>Campaign Name</th>
                  <th>Amount</th>
                  <th>Multisig Status</th>
                  <th>Purpose</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${adminSigRows}
              </tbody>
            </table>
          </div>
        </div>

        <!-- User & Role Management Table -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-user-gear"></i> ${isVi ? "Quản lý Người dùng & Phân quyền" : "User Account Registry & Permissions Management"}</h3>
          <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:12px;">${isVi ? "Xem danh sách tài khoản trong hệ thống, cấp lại quyền và khóa ví nếu có hành vi gian lận." : "Inspect accounts database, alter roles dynamically, or toggle wallet suspension status."}</p>
          <div class="table-container" style="border:none;">
            <table class="audit-table">
              <thead>
                <tr>
                  <th>${isVi ? "Họ tên" : "Account Name"}</th>
                  <th>Email</th>
                  <th>${isVi ? "Ví liên kết" : "Wallet Address"}</th>
                  <th>${isVi ? "Vai trò" : "Assigned Role"}</th>
                  <th>${isVi ? "Trạng thái" : "Status"}</th>
                  <th>${isVi ? "Hành động" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                ${userRows}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Blacklisted addresses -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-user-slash"></i> ${isVi ? translations.vi.adminSuspendedWallets : translations.en.adminSuspendedWallets}</h3>
          
          <form id="admin-blacklist-form" style="display:flex; gap:10px; margin: 15px 0;">
            <input type="text" id="admin-blacklist-address" placeholder="0x..." required style="flex:1; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); font-family:monospace;">
            <button type="submit" class="primary-btn" style="background:var(--danger); border-color:var(--danger);">
              <i class="fas fa-ban"></i> ${isVi ? translations.vi.adminBtnSuspend : translations.en.adminBtnSuspend}
            </button>
          </form>

          <div class="table-container" style="border:none; margin-top:10px;">
            <table class="admin-log-table">
              <thead>
                <tr>
                  <th>Wallet Address</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${blacklistRows}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Node logs -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-terminal"></i> ${isVi ? translations.vi.adminLogTitle : translations.en.adminLogTitle}</h3>
          <div class="system-logs-container" id="admin-node-logs" style="margin-top:15px;">
            ${logHTML}
          </div>
        </div>
      </div>
    `;

    // Config form listener
    const cForm = document.getElementById("admin-config-form");
    if (cForm) {
      cForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fVal = document.getElementById("admin-fee-slider").value;
        const checkedChains = Array.from(document.querySelectorAll("input[name='active-chain']:checked")).map(el => el.value);
        
        localStorage.setItem("chainhope_platform_fee", fVal);
        localStorage.setItem("chainhope_active_chains", JSON.stringify(checkedChains));
        
        this.logSystemEvent(`Platform fee updated to ${fVal}%. Active chains: ${checkedChains.join(", ")}`);
        alert(isVi ? "Đã cập nhật cấu hình hệ thống!" : "System configuration saved successfully!");
        this.renderDashboard();
      });

      document.getElementById("admin-fee-slider").addEventListener("input", (e) => {
        document.getElementById("admin-fee-val").textContent = e.target.value + "%";
      });
    }

    // Blacklist form listener
    const bForm = document.getElementById("admin-blacklist-form");
    if (bForm) {
      bForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const address = document.getElementById("admin-blacklist-address").value.trim().toLowerCase();
        
        if (address.length !== 42 || !address.startsWith("0x")) {
          alert(isVi ? "Vui lòng nhập địa chỉ ví ERC-20 hợp lệ!" : "Please enter a valid ERC-20 wallet address!");
          return;
        }

        const bl = JSON.parse(localStorage.getItem("chainhope_blacklist") || "[]");
        if (!bl.includes(address)) {
          bl.push(address);
          localStorage.setItem("chainhope_blacklist", JSON.stringify(bl));
          this.logSystemEvent(`Admin blacklisted wallet address: ${address}`);
        }
        bForm.reset();
        this.renderDashboard();
      });
    }

    // Live update block height UI
    const logUpdateHandler = () => {
      const uLogs = JSON.parse(localStorage.getItem("chainhope_node_logs") || "[]");
      const blockEl = document.getElementById("node-block-height");
      const logsEl = document.getElementById("admin-node-logs");
      
      if (blockEl) blockEl.textContent = "#" + (189452 + uLogs.length).toLocaleString();
      if (logsEl) {
        logsEl.innerHTML = uLogs.map(l => {
          let cssClass = "";
          if (l.includes("WARN")) cssClass = "warn";
          if (l.includes("ERR")) cssClass = "error";
          return `<div class="log-entry ${cssClass}">${l}</div>`;
        }).reverse().join("");
      }
    };
    
    // Remove previous listener to avoid multiples
    window.removeEventListener("nodeLogUpdated", this.lastLogHandler);
    this.lastLogHandler = logUpdateHandler;
    window.addEventListener("nodeLogUpdated", logUpdateHandler);
  }

  unsuspendWallet(addr) {
    const user = window.auth.getCurrentUser();
    if (!user || user.role !== "admin") {
      alert("Error: Unauthorized! Only administrators can manage blacklisted wallets.");
      return;
    }
    const bl = JSON.parse(localStorage.getItem("chainhope_blacklist") || "[]");
    const filtered = bl.filter(a => a !== addr);
    localStorage.setItem("chainhope_blacklist", JSON.stringify(filtered));
    this.logSystemEvent(`Admin removed wallet from blacklist: ${addr}`);
    this.renderDashboard();
  }

  toggleUserStatus(walletAddress) {
    const user = window.auth.getCurrentUser();
    if (!user || user.role !== "admin") {
      alert("Error: Unauthorized! Only administrators can suspend or unsuspend users.");
      return;
    }
    const isVi = window.currentLang === "vi";
    const bl = JSON.parse(localStorage.getItem("chainhope_blacklist") || "[]");
    const wallet = walletAddress.toLowerCase();
    
    let newBl;
    if (bl.includes(wallet)) {
      newBl = bl.filter(a => a !== wallet);
      this.logSystemEvent(`Admin unblocked user wallet: ${wallet}`);
      alert(isVi ? "Đã mở khóa ví người dùng thành công!" : "Wallet suspended status removed successfully!");
    } else {
      newBl = [...bl, wallet];
      this.logSystemEvent(`Admin blacklisted user wallet: ${wallet}`);
      alert(isVi ? "Đã khóa ví người dùng thành công!" : "User wallet blacklisted successfully!");
    }
    
    localStorage.setItem("chainhope_blacklist", JSON.stringify(newBl));
    this.renderDashboard();
  }

  changeUserRole(email, newRole) {
    const user = window.auth.getCurrentUser();
    if (!user || user.role !== "admin") {
      alert("Error: Unauthorized! Only administrators can change user roles.");
      return;
    }
    const isVi = window.currentLang === "vi";
    const users = JSON.parse(localStorage.getItem("chainhope_users") || "[]");
    const idx = users.findIndex(u => u.email === email);
    
    if (idx !== -1) {
      users[idx].role = newRole;
      localStorage.setItem("chainhope_users", JSON.stringify(users));
      this.logSystemEvent(`Admin modified role for ${email} to: ${newRole}`);
      
      // If modification applies to current logged user, update session dynamically
      const currentUser = window.auth.getCurrentUser();
      if (currentUser && currentUser.email === email) {
        const session = JSON.parse(localStorage.getItem("chainhope_session") || "{}");
        session.role = newRole;
        localStorage.setItem("chainhope_session", JSON.stringify(session));
        
        // Dispatch session event to refresh navigation bars and UI views instantly
        window.dispatchEvent(new CustomEvent("authChanged"));
      } else {
        this.renderDashboard();
      }
      
      alert(isVi ? "Cập nhật phân quyền thành công!" : "User permissions updated successfully!");
    }
  }

  rescanStuckTx(hash) {
    const isVi = window.currentLang === "vi";
    if (!hash.startsWith("0x") || hash.length < 10) {
      alert(isVi ? "Vui lòng nhập TxHash hợp lệ bắt đầu bằng 0x!" : "Please enter a valid TxHash starting with 0x!");
      return;
    }
    
    // Check if tx already exists
    const tx = window.explorer.getByHash(hash);
    if (tx) {
      alert(isVi 
        ? `Giao dịch đã tồn tại! Trạng thái: ${tx.status === 'allocated' ? 'Đã giải ngân' : 'Đã xác nhận on-chain'}.` 
        : `Transaction already exists! Status: ${tx.status === 'allocated' ? 'Allocated' : 'Confirmed on-chain'}.`);
      return;
    }
    
    // Otherwise, mock-import it!
    const campaigns = window.campaigns || window.defaultCampaigns;
    const camp = campaigns[Math.floor(Math.random() * campaigns.length)];
    const coin = ["USDT", "ETH", "BTC"][Math.floor(Math.random() * 3)];
    const cryptoAmount = coin === "USDT" ? 1000 : coin === "ETH" ? 0.35 : 0.015;
    const usdVal = coin === "USDT" ? 1000 : coin === "ETH" ? 1050 : 900;
    
    // Add transaction
    const newTx = window.explorer.addTransaction(
      "0x" + Array.from({length: 40}, () => Math.floor(Math.random() * 16).toString(16)).join(""),
      camp ? camp.walletAddress : "0xCharityPool",
      camp ? camp.id : "yagi-relief",
      coin,
      cryptoAmount,
      usdVal
    );
    
    // Override hash
    newTx.txHash = hash;
    newTx.donorEmail = "recovered-tx@chainhope.org";
    window.explorer.saveToStorage();
    
    // Update campaign raised funds
    if (camp) {
      camp.raisedUSD += usdVal;
      localStorage.setItem("donor_campaigns", JSON.stringify(campaigns));
      window.campaigns = campaigns;
    }
    
    this.logSystemEvent(`Admin rescanned and recovered stuck transaction: ${hash}`);
    window.dispatchEvent(new CustomEvent("ledgerUpdated"));
    window.dispatchEvent(new CustomEvent("campaignsUpdated"));
    this.renderDashboard();
    
    alert(isVi 
      ? `Đã khôi phục thành công giao dịch bị treo!\nĐồng coin: ${coin}\nSố tiền: ${cryptoAmount} ${coin} ($${usdVal})\nChiến dịch: ${camp ? camp.titleVi : ''}`
      : `Successfully recovered stuck transaction!\nToken: ${coin}\nAmount: ${cryptoAmount} ${coin} ($${usdVal})\nCampaign: ${camp ? camp.titleEn : ''}`);
  }

  // CHARTS RENDERING INTERACTION
  renderCharts(txs, isVi) {
    const coinData = {
      BTC: 0,
      ETH: 0,
      SOL: 0,
      USDC: 0,
      USDT: 0
    };
    
    txs.forEach(tx => {
      if (coinData[tx.coin] !== undefined) {
        coinData[tx.coin] += tx.amountUSD;
      }
    });

    const coinCtx = document.getElementById("chart-coins-dist");
    if (coinCtx) {
      if (this.charts.coins) this.charts.coins.destroy();
      this.charts.coins = new Chart(coinCtx, {
        type: "doughnut",
        data: {
          labels: Object.keys(coinData),
          datasets: [{
            data: Object.values(coinData),
            backgroundColor: ["#f5a623", "#627eea", "#a03cff", "#2775ca", "#26a17b"],
            borderColor: "#ffffff",
            borderWidth: 1.5
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "right",
              labels: {
                color: "#475569",
                font: { family: "Inter", weight: 600, size: 10 }
              }
            }
          }
        }
      });
    }
  }
}

// Instantiation global
const dashboardManagerInstance = new DashboardManager();
Object.defineProperty(window, "dashboard", {
  value: dashboardManagerInstance,
  writable: true,
  configurable: true,
  enumerable: true
});
