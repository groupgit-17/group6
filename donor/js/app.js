// js/app.js

class PlatformApp {
  constructor() {
    this.currentLang = "en";
    this.cryptoPrices = {
      BTC: 65000,
      ETH: 3400,
      SOL: 180,
      USDT: 1.0,
      USDC: 1.0
    };
    
    // Donation Wizard State
    this.wizard = {
      step: 1,
      selectedCampaignId: "",
      selectedCoin: "ETH",
      amountCrypto: 0,
      donorName: "",
      donorEmail: ""
    };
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

  async init() {
    window.currentLang = this.currentLang;
    
    // Load Campaigns (with localStorage persistence)
    const savedCampaigns = localStorage.getItem("donor_campaigns");
    if (savedCampaigns) {
      const parsed = JSON.parse(savedCampaigns);
      const needsUpdate = parsed.length < window.defaultCampaigns.length || !parsed[0].hasOwnProperty("expenseProofs");
      if (needsUpdate) {
        window.campaigns = [...window.defaultCampaigns];
        localStorage.setItem("donor_campaigns", JSON.stringify(window.campaigns));
      } else {
        window.campaigns = parsed;
      }
    } else {
      window.campaigns = [...window.defaultCampaigns];
      localStorage.setItem("donor_campaigns", JSON.stringify(window.campaigns));
    }

    // Set active route and event listeners
    window.addEventListener("hashchange", () => this.handleRouting());
    window.addEventListener("campaignsUpdated", () => this.renderCharityRegistry());
    window.addEventListener("authChanged", () => {
      this.translateUI();
      this.syncAppViewState();
    });
    
    // Live Price Feed
    await this.fetchCryptoPrices();
    setInterval(() => this.fetchCryptoPrices(), 60000); // update every 1 minute
    
    // Initialize Submodules
    window.dashboard.init();
    
    // Setup general listeners
    this.setupUIEventListeners();
    
    // First load layout routing & language translation
    this.syncAppViewState();
    this.translateUI();
    this.renderStats();
  }

  setupUIEventListeners() {
    // Language Switcher
    const langBtn = document.getElementById("btn-lang-switch");
    if (langBtn) {
      langBtn.addEventListener("click", () => {
        this.currentLang = this.currentLang === "vi" ? "en" : "vi";
        window.currentLang = this.currentLang;
        localStorage.setItem("donor_lang", this.currentLang);
        this.translateUI();
        this.renderStats();
        this.renderCharityRegistry();
        this.updateFeaturedCampaigns();
        window.dashboard.renderDashboard();
        this.renderExplorerLedger();
        
        // Update language button display
        langBtn.textContent = this.currentLang === "vi" ? "EN" : "VI";
      });
      langBtn.textContent = this.currentLang === "vi" ? "EN" : "VI";
    }

    // Connect Wallet Button (Nav)
    const connectBtns = document.querySelectorAll(".btn-wallet-conn");
    connectBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        if (window.wallet.isConnected) {
          window.wallet.disconnect();
        } else {
          document.getElementById("wallet-modal").style.display = "flex";
        }
      });
    });

    // Wallet Select Buttons
    const walletOptions = document.querySelectorAll(".wallet-select-item");
    walletOptions.forEach(opt => {
      opt.addEventListener("click", (e) => {
        const type = e.currentTarget.getAttribute("data-wallet");
        window.wallet.connect(type);
        document.getElementById("wallet-modal").style.display = "none";
        
        // Show success connection alert
        const isVi = this.currentLang === "vi";
        alert(isVi ? "Kết nối ví ảo thành công! Số dư đã được nạp thử nghiệm." : "Virtual Wallet Connected! Demo balances have been loaded.");
      });
    });

    // Modal Close Buttons
    document.querySelectorAll(".close-modal").forEach(closeBtn => {
      closeBtn.addEventListener("click", (e) => {
        e.currentTarget.closest(".modal-overlay").style.display = "none";
      });
    });

    // Close modals when clicking on the overlay background
    document.querySelectorAll(".modal-overlay").forEach(overlay => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          overlay.style.display = "none";
        }
      });
    });

    // Faucet Trigger in Wallet state updates
    window.addEventListener("walletUpdated", (e) => {
      this.updateWalletUI(e.detail);
      if (e.detail.isConnected) {
        window.auth.loginWithWallet(e.detail.address);
      } else {
        const u = window.auth.getCurrentUser();
        if (u && u.isWallet) {
          window.auth.logout();
        }
      }
    });
    this.updateWalletUI(window.wallet);

    // Donate Wizard inputs
    const cryptoInput = document.getElementById("donate-coin-amount");
    if (cryptoInput) {
      cryptoInput.addEventListener("input", (e) => {
        this.wizard.amountCrypto = parseFloat(e.target.value) || 0;
        this.updateUSDConversion();
      });
    }

    const coinSelector = document.getElementById("donate-coin-select");
    if (coinSelector) {
      coinSelector.addEventListener("change", (e) => {
        this.wizard.selectedCoin = e.target.value;
        this.updateUSDConversion();
        this.updateWizardWalletBalance();
      });
    }

    const donateCampSelect = document.getElementById("donate-campaign-select");
    if (donateCampSelect) {
      donateCampSelect.addEventListener("change", (e) => {
        this.wizard.selectedCampaignId = e.target.value;
        this.updateCampaignPreview();
      });
    }

    // Faucet Button on widget
    const faucetBtn = document.getElementById("btn-widget-faucet");
    if (faucetBtn) {
      faucetBtn.addEventListener("click", () => {
        if (!window.wallet.isConnected) return;
        const added = window.wallet.faucet(this.wizard.selectedCoin);
        const isVi = this.currentLang === "vi";
        alert(`${isVi ? "Đã nạp thêm" : "Added"} ${added} ${this.wizard.selectedCoin} ${isVi ? "vào ví ảo!" : "to virtual wallet!"}`);
      });
    }
  }

  async fetchCryptoPrices() {
    try {
      const response = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,tether,usd-coin&vs_currencies=usd");
      if (response.ok) {
        const data = await response.json();
        this.cryptoPrices.BTC = data.bitcoin.usd;
        this.cryptoPrices.ETH = data.ethereum.usd;
        this.cryptoPrices.SOL = data.solana.usd;
        this.cryptoPrices.USDT = data.tether.usd;
        this.cryptoPrices.USDC = data["usd-coin"].usd;
        console.log("Prices updated successfully from CoinGecko API");
      }
    } catch (e) {
      console.warn("CoinGecko API rate limit or error, using static fallback prices.", e);
    }
    this.updateUSDConversion();
    this.updateLivePriceSidebar();
  }

  updateLivePriceSidebar() {
    const btcEl = document.getElementById("price-btc");
    const ethEl = document.getElementById("price-eth");
    const solEl = document.getElementById("price-sol");
    const usdtEl = document.getElementById("price-usdt");
    const usdcEl = document.getElementById("price-usdc");
    
    if (btcEl) btcEl.textContent = `$${this.cryptoPrices.BTC.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    if (ethEl) ethEl.textContent = `$${this.cryptoPrices.ETH.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    if (solEl) solEl.textContent = `$${this.cryptoPrices.SOL.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    if (usdtEl) usdtEl.textContent = `$${this.cryptoPrices.USDT.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    if (usdcEl) usdcEl.textContent = `$${this.cryptoPrices.USDC.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
  }

  updateUSDConversion() {
    const rate = this.cryptoPrices[this.wizard.selectedCoin] || 1.0;
    const usdVal = this.wizard.amountCrypto * rate;
    const el = document.getElementById("donate-usd-value");
    if (el) {
      el.textContent = `$${usdVal.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    }
  }

  updateWizardWalletBalance() {
    const balEl = document.getElementById("widget-wallet-balance-num");
    const container = document.getElementById("widget-wallet-balance");
    if (!balEl || !container) return;

    if (window.wallet.isConnected) {
      const bal = window.wallet.balances[this.wizard.selectedCoin] || 0;
      balEl.textContent = `${bal} ${this.wizard.selectedCoin}`;
      container.style.display = "flex"; // flex matching style.css
    } else {
      container.style.display = "none";
    }
  }

  updateWalletUI(walletState) {
    const isVi = this.currentLang === "vi";
    const walletBtns = document.querySelectorAll(".btn-wallet-conn");
    
    walletBtns.forEach(btn => {
      if (walletState.isConnected) {
        const truncAddr = walletState.address.slice(0, 6) + "..." + walletState.address.slice(-4);
        btn.innerHTML = `<i class="fas fa-wallet"></i> ${truncAddr}`;
        btn.classList.add("connected");
      } else {
        btn.innerHTML = `<i class="fas fa-wallet"></i> <span data-translate="btnConnectWallet">${isVi ? translations.vi.btnConnectWallet : translations.en.btnConnectWallet}</span>`;
        btn.classList.remove("connected");
      }
    });

    this.updateWizardWalletBalance();
  }

  translateUI() {
    const lang = this.currentLang;
    const dict = translations[lang];
    
    // Find all elements with data-translate attribute
    document.querySelectorAll("[data-translate]").forEach(el => {
      const key = el.getAttribute("data-translate");
      if (dict[key]) {
        if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
          el.placeholder = dict[key];
        } else {
          el.innerHTML = dict[key];
        }
      }
    });
  }

  syncAppViewState() {
    const gate = document.getElementById("global-login-gate");
    const appContainer = document.getElementById("app-container");
    if (!gate || !appContainer) return;

    const user = window.auth.getCurrentUser();
    const navUl = document.querySelector("nav ul");

    if (window.auth.isLoggedIn() && user) {
      gate.style.display = "none";
      appContainer.style.display = "block";
      
      const isVi = this.currentLang === "vi";

      // Hide wallet connect button and status display for non-donor roles
      const walletConnBtn = document.querySelector(".btn-wallet-conn");
      const userStatusDisplay = document.getElementById("user-status-display");
      if (user.role === "donor") {
        if (walletConnBtn) walletConnBtn.style.display = "inline-flex";
        if (userStatusDisplay) {
          userStatusDisplay.style.display = "inline-block";
          userStatusDisplay.textContent = user.isAnonymous ? (isVi ? "Ẩn danh" : "Anonymous") : user.name;
        }
      } else {
        if (walletConnBtn) walletConnBtn.style.display = "none";
        if (userStatusDisplay) userStatusDisplay.style.display = "none";
      }

      // Dynamically rebuild navigation based on active role
      if (navUl) {
        if (user.role === "donor") {
          const showDashboard = !user.isAnonymous;
          navUl.innerHTML = `
            <li><a href="#home" data-translate="navHome">Home</a></li>
            <li><a href="#charities" data-translate="navCharities">Charities</a></li>
            <li><a href="#donate" data-translate="navDonate">Donate</a></li>
            <li><a href="#explorer" data-translate="navExplorer">Blockchain Ledger</a></li>
            ${showDashboard ? '<li><a href="#dashboard" data-translate="navDashboard">Dashboard</a></li>' : ''}
          `;
        } else if (user.role === "ngo") {
          navUl.innerHTML = `
            <li><a href="#dashboard" style="font-weight:600;"><i class="fas fa-folder-open icon-margin"></i> My Campaigns</a></li>
            <li><a href="#explorer"><i class="fas fa-cubes icon-margin"></i> Blockchain Ledger</a></li>
          `;
        } else if (user.role === "auditor") {
          navUl.innerHTML = `
            <li><a href="#dashboard" style="font-weight:600;"><i class="fas fa-shield-halved icon-margin"></i> Audit Desk</a></li>
            <li><a href="#explorer"><i class="fas fa-cubes icon-margin"></i> Blockchain Ledger</a></li>
          `;
        } else if (user.role === "admin") {
          navUl.innerHTML = `
            <li><a href="#dashboard" style="font-weight:600;"><i class="fas fa-user-gear icon-margin"></i> Admin Console</a></li>
            <li><a href="#explorer"><i class="fas fa-cubes icon-margin"></i> Blockchain Ledger</a></li>
          `;
        }
      }

      const currentHash = window.location.hash || "#home";
      if (user.role !== "donor" && (currentHash === "#home" || currentHash === "#charities" || currentHash === "#donate" || !window.location.hash)) {
        window.location.hash = "#dashboard";
      } else {
        this.handleRouting();
      }
    } else {
      gate.style.display = "block";
      appContainer.style.display = "none";
      window.location.hash = "#home";
      if (navUl) navUl.innerHTML = "";
    }
  }

  handleRouting() {
    const hash = window.location.hash || "#home";
    const user = window.auth.getCurrentUser();

    // Route Guard: Restrict non-donors from accessing public pages
    if (user && user.role !== "donor" && (hash === "#home" || hash === "#charities" || hash === "#donate")) {
      window.location.hash = "#dashboard";
      return;
    }
    
    // Remove active class from all sections & nav items
    document.querySelectorAll(".page-section").forEach(s => s.classList.remove("active"));
    document.querySelectorAll("nav ul li a").forEach(a => a.classList.remove("active"));

    // Activate selected section
    let targetSection = document.querySelector(hash);
    if (!targetSection) {
      const sectionName = hash.replace(/^#/, "");
      targetSection = document.querySelector(`[data-section="${sectionName}"]`);
    }
    if (targetSection) {
      targetSection.classList.add("active");
    }

    // Highlight nav link
    const activeNav = document.querySelector(`nav ul li a[href="${hash}"]`);
    if (activeNav) {
      activeNav.classList.add("active");
    }

    // Reposition the shared donation widget dynamically
    const widget = document.getElementById("shared-donation-widget");
    if (widget) {
      if (hash === "#donate") {
        const slot = document.getElementById("donate-widget-slot");
        if (slot) slot.appendChild(widget);
      } else {
        const slot = document.getElementById("hero-widget-slot");
        if (slot) slot.appendChild(widget);
      }
    }

    // Page-specific initializers
    if (hash === "#home") {
      this.updateFeaturedCampaigns();
    } else if (hash === "#charities") {
      this.renderCharityRegistry();
    } else if (hash === "#donate") {
      this.initDonationWizard();
    } else if (hash === "#explorer") {
      this.renderExplorerLedger();
    } else if (hash === "#dashboard") {
      const user = window.auth.getCurrentUser();
      if (user && user.role === "donor" && user.isAnonymous) {
        window.location.hash = "#home";
        return;
      }
      window.dashboard.renderDashboard();
    }

    // Scroll to top
    window.scrollTo(0, 0);
  }

  renderStats() {
    const isVi = this.currentLang === "vi";
    const txs = window.explorer.getAll();
    const totalUSD = txs.reduce((sum, tx) => sum + tx.amountUSD, 0);
    
    const totalDonatedEl = document.getElementById("stat-total-donated-num");
    const charitiesEl = document.getElementById("stat-charities-num");
    const txCountEl = document.getElementById("stat-tx-num");

    if (totalDonatedEl) totalDonatedEl.textContent = `$${totalUSD.toLocaleString("en-US", {maximumFractionDigits: 0})}`;
    if (charitiesEl) charitiesEl.textContent = window.campaigns.length.toString();
    if (txCountEl) txCountEl.textContent = txs.length.toString();
  }

  updateFeaturedCampaigns() {
    const isVi = this.currentLang === "vi";
    const container = document.getElementById("featured-campaigns-grid");
    if (!container) return;

    // Display first 6 approved campaigns
    const list = window.campaigns.filter(c => c.status !== "pending").slice(0, 6);
    container.innerHTML = list.map(c => this.generateCampaignCardHTML(c, isVi)).join("");
  }

  renderCharityRegistry() {
    const isVi = this.currentLang === "vi";
    const container = document.getElementById("charity-cards-grid");
    if (!container) return;

    // Set event listener for category tabs if not set
    const filterTabs = document.querySelectorAll(".category-tab");
    filterTabs.forEach(tab => {
      if (!tab.dataset.listenerSet) {
        tab.addEventListener("click", (e) => {
          filterTabs.forEach(t => t.classList.remove("active"));
          e.currentTarget.classList.add("active");
          this.filterCharities();
        });
        tab.dataset.listenerSet = "true";
      }
    });

    const searchInput = document.getElementById("charity-search");
    if (searchInput && !searchInput.dataset.listenerSet) {
      searchInput.addEventListener("input", () => this.filterCharities());
      searchInput.dataset.listenerSet = "true";
    }

    this.filterCharities();
  }

  filterCharities() {
    const isVi = this.currentLang === "vi";
    const container = document.getElementById("charity-cards-grid");
    const activeTab = document.querySelector(".category-tab.active");
    const category = activeTab ? activeTab.getAttribute("data-category") : "all";
    const searchVal = document.getElementById("charity-search").value.toLowerCase().trim();

    let filtered = window.campaigns.filter(c => c.status !== "pending");

    if (category !== "all") {
      filtered = filtered.filter(c => c.category === category);
    }

    if (searchVal) {
      filtered = filtered.filter(c => 
        c.titleVi.toLowerCase().includes(searchVal) ||
        c.titleEn.toLowerCase().includes(searchVal) ||
        c.charityVi.toLowerCase().includes(searchVal) ||
        c.charityEn.toLowerCase().includes(searchVal)
      );
    }

    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state-table full-width">${isVi ? "Không tìm thấy chiến dịch nào tương thích." : "No matching campaigns found."}</div>`;
      return;
    }

    container.innerHTML = filtered.map(c => this.generateCampaignCardHTML(c, isVi)).join("");
  }

  generateCampaignCardHTML(c, isVi) {
    const percent = Math.min(100, Math.round((c.raisedUSD / c.targetUSD) * 100));
    const title = isVi ? c.titleVi : c.titleEn;
    const charity = isVi ? c.charityVi : c.charityEn;
    const desc = isVi ? c.descriptionVi : c.descriptionEn;

    const categoryIcons = {
      disaster: 'fa-house-damage',
      environment: 'fa-tree',
      health: 'fa-hand-holding-medical',
      education: 'fa-graduation-cap',
      human_rights: 'fa-scale-balanced',
      arts: 'fa-palette'
    };
    const iconClass = categoryIcons[c.category] || 'fa-globe';

    const textColors = {
      disaster: "#4facfe",
      environment: "#10b981",
      health: "#f59e0b",
      education: "#9b59b6",
      human_rights: "#e11d48",
      arts: "#8b5cf6"
    };
    const accentColor = textColors[c.category] || "#113f3d";

    // Check if verified NGO
    const users = JSON.parse(localStorage.getItem("chainhope_users") || "[]");
    const ngoUser = users.find(u => u.name === c.charityVi || u.name === c.charityEn);
    let isVerifiedNGO = false;
    if (ngoUser) {
      const savedProfile = localStorage.getItem("ngo_profile_" + ngoUser.email);
      if (savedProfile) {
        const profile = JSON.parse(savedProfile);
        isVerifiedNGO = profile.kycStatus === "verified";
      }
    } else {
      if (charity.includes("Blue Cross") || charity.includes("Tấm Lòng Vàng") || charity.includes("Red Cross")) {
        isVerifiedNGO = true;
      }
    }

    const verifiedBadge = isVerifiedNGO ? `<span style="color:#10b981; font-weight:bold; margin-left:4px;" title="Verified NGO"><i class="fas fa-check-circle"></i></span>` : "";

    return `
      <div class="charity-card">
        <div class="charity-card-image" style="background-image: url('${c.image}'); background-size: cover; background-position: center;">
          <i class="fas ${iconClass} charity-card-placeholder-icon" style="opacity: 0.1;"></i>
          <span class="charity-card-badge">${c.category}</span>
        </div>
        <div class="charity-card-body">
          <h4 class="charity-card-org" style="color: ${accentColor}; display:flex; align-items:center; gap:4px;">${charity} ${verifiedBadge}</h4>
          <h3 class="charity-card-title">${title}</h3>
          <p class="charity-card-desc">${desc.slice(0, 95)}...</p>
          
          <div class="charity-progress-bar">
            <div class="charity-progress-fill" style="width: ${percent}%; background-color: ${accentColor};"></div>
          </div>
          <div class="charity-progress-labels">
            <span><strong>$${c.raisedUSD.toLocaleString()}</strong> ${isVi ? "đã góp" : "raised"}</span>
            <span style="color: ${accentColor};"><strong>${percent}%</strong></span>
          </div>
          
          <div class="charity-card-actions">
            <button class="secondary-btn" onclick="app.showCharityDetails('${c.id}')">${isVi ? "Chi tiết" : "Details"}</button>
            <button class="primary-btn" onclick="app.startDonation('${c.id}')" style="background-color: ${accentColor}; color: white; box-shadow: none;">${isVi ? "Quyên góp" : "Donate"}</button>
          </div>
        </div>
      </div>
    `;
  }

  showCharityDetails(campaignId) {
    const isVi = this.currentLang === "vi";
    const c = window.campaigns.find(camp => camp.id === campaignId);
    if (!c) return;

    const modal = document.getElementById("charity-detail-modal");
    const container = document.getElementById("charity-detail-content");
    if (!modal || !container) return;

    const percent = Math.min(100, Math.round((c.raisedUSD / c.targetUSD) * 100));
    
    // Construct expense disclosures block
    let expenseHTML = "";
    if (c.expenseProofs && c.expenseProofs.length > 0) {
      expenseHTML = `
        <div style="margin-top: 20px; border-top: 1px dashed var(--border-color); padding-top: 15px;">
          <h4 style="margin: 0 0 10px 0; color: var(--primary); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.02em;"><i class="fas fa-file-invoice-dollar icon-margin" style="color: var(--accent-gold);"></i> ${isVi ? "Minh chứng chi tiêu thực tế" : "Real-world Expense Disclosures"}</h4>
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${c.expenseProofs.map(p => `
              <div style="background:var(--bg-gray); border:1px solid var(--border-color); padding:10px; border-radius:var(--radius-sm); font-size:0.82rem;">
                <div style="display:flex; justify-content:space-between; font-weight:600; margin-bottom:4px;">
                  <span>${this.escapeHTML(p.desc || p.description || p.purpose || (isVi ? "Chi tiêu thực địa" : "Field expense"))}</span>
                  <span style="color:var(--success); font-weight:600;">$${p.amount.toLocaleString()}</span>
                </div>
                <div style="display:flex; justify-content:space-between; font-size:0.75rem; color:var(--text-muted);">
                  <span>${isVi ? "Ngày" : "Date"}: ${p.date}</span>
                  <a href="${p.proofUrl}" target="_blank" style="color:var(--accent-gold); font-weight:600; text-decoration:none;"><i class="fas fa-external-link-alt"></i> ${isVi ? "Hóa đơn gốc" : "View Receipt"}</a>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }

    // Check if verified NGO
    const users = JSON.parse(localStorage.getItem("chainhope_users") || "[]");
    const ngoUser = users.find(u => u.name === c.charityVi || u.name === c.charityEn);
    let isVerifiedNGO = false;
    const charity = isVi ? c.charityVi : c.charityEn;
    if (ngoUser) {
      const savedProfile = localStorage.getItem("ngo_profile_" + ngoUser.email);
      if (savedProfile) {
        const profile = JSON.parse(savedProfile);
        isVerifiedNGO = profile.kycStatus === "verified";
      }
    } else {
      if (charity.includes("Blue Cross") || charity.includes("Tấm Lòng Vàng") || charity.includes("Red Cross")) {
        isVerifiedNGO = true;
      }
    }
    const verifiedBadge = isVerifiedNGO ? `<span style="color:#10b981; font-weight:bold; margin-left:4px;" title="Verified NGO"><i class="fas fa-check-circle"></i> Verified</span>` : "";

    container.innerHTML = `
      <div style="height: 180px; width: calc(100% + 70px); margin: -35px -35px 25px -35px; background-image: url('${c.image}'); background-size: cover; background-position: center; border-bottom: 1px solid var(--border-color); position: relative;">
        <span class="charity-card-badge" style="top: 20px; left: 25px;">${c.category}</span>
      </div>
      <h2 style="margin-top: 0; color: var(--primary); font-family: var(--font-heading); font-size: 1.5rem; line-height: 1.3;">${isVi ? c.titleVi : c.titleEn}</h2>
      <h4 style="color: var(--accent-gold); margin: 4px 0 20px 0; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; display:flex; align-items:center; gap:5px;">${charity} ${verifiedBadge}</h4>
      
      <div style="margin-bottom: 20px;">
        <h3 style="font-size: 0.95rem; font-family: var(--font-heading); font-weight: 700; color: var(--primary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.03em;">${isVi ? "Giới thiệu chiến dịch" : "Campaign Description"}</h3>
        <p style="line-height: 1.6; font-size: 0.88rem; color: var(--text-muted);">${isVi ? c.descriptionVi : c.descriptionEn}</p>
      </div>

      <div style="margin-bottom: 20px; border-left: 3px solid var(--accent-gold); padding-left: 12px; background-color: var(--bg-ivory); padding-top: 10px; padding-bottom: 10px;">
        <h3 style="font-size: 0.95rem; font-family: var(--font-heading); font-weight: 700; color: var(--primary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.03em;">${isVi ? "Tại sao phải quyên góp?" : "Why Donate to this Campaign?"}</h3>
        <p style="line-height: 1.6; font-size: 0.88rem; color: var(--text-dark); font-weight: 500;">${isVi ? (c.whyDonateVi || "Đang cập nhật...") : (c.whyDonateEn || "Updating...")}</p>
      </div>

      <div class="charity-detail-stat-row" style="margin-bottom: 20px;">
        <div class="charity-detail-stat-box">
          <div class="val">$${c.raisedUSD.toLocaleString()}</div>
          <div class="lbl">${isVi ? "Đã nhận" : "Received"}</div>
        </div>
        <div class="charity-detail-stat-box">
          <div class="val">$${c.targetUSD.toLocaleString()}</div>
          <div class="lbl">${isVi ? "Mục tiêu" : "Target"}</div>
        </div>
        <div class="charity-detail-stat-box">
          <div class="val">${percent}%</div>
          <div class="lbl">${isVi ? "Tiến trình" : "Progress"}</div>
        </div>
      </div>

      <div style="background-color: var(--bg-gray); border: 1px solid var(--border-color); padding: 15px; border-radius: var(--radius-sm); display: flex; flex-direction: column; gap: 12px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h4 style="margin: 0; color: var(--primary); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.02em;"><i class="fas fa-file-invoice-dollar icon-margin" style="color: var(--accent-gold);"></i> ${isVi ? "Hồ sơ Pháp lý & Kiểm toán" : "Compliance & Audit Info"}</h4>
          <span class="compliance-stamp verified"><i class="fas fa-shield-check"></i> ${isVi ? "Đã xác thực" : "Auditor Verified"}</span>
        </div>
        <span style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4;">${isVi ? (c.orgInfoVi || "Giấy phép đang cập nhật...") : (c.orgInfoEn || "Audits updating...")}</span>
        
        <div style="border-top: 1px solid var(--border-color); padding-top: 12px;">
          <h4 style="margin: 0 0 4px 0; color: var(--primary); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.02em;"><i class="fas fa-shield-halved icon-margin" style="color: var(--accent-gold);"></i> ${isVi ? "Thông tin địa chỉ ví nhận tài trợ" : "On-chain Wallet Address"}</h4>
          <code style="font-family: monospace; font-size: 0.78rem; word-break: break-all; color: var(--text-dark);">${c.walletAddress}</code>
        </div>
        
        <div style="border-top: 1px solid var(--border-color); padding-top: 12px;">
          <h4 style="margin: 0 0 4px 0; color: var(--primary); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.02em;"><i class="fas fa-square-check icon-margin" style="color: var(--success);"></i> ${isVi ? "Tác động thực địa được kiểm chứng" : "Verified Social Impact"}</h4>
          <span style="font-size: 0.82rem; color: var(--success); font-weight: 600;">✓ ${isVi ? c.impactVi : c.impactEn}</span>
        </div>
      </div>
      
      ${expenseHTML}
      
      <div style="margin-top: 25px; display: flex; justify-content: flex-end; gap: 10px;">
        <button class="secondary-btn" onclick="document.getElementById('charity-detail-modal').style.display='none'" style="border-color: var(--border-color); color: var(--text-muted); text-transform: uppercase; font-size: 0.8rem; padding: 10px 18px;">
          ${isVi ? "Đóng" : "Close"}
        </button>
        <button class="primary-btn" onclick="document.getElementById('charity-detail-modal').style.display='none'; app.startDonation('${c.id}')" style="text-transform: uppercase; font-size: 0.8rem; padding: 10px 18px;">
          <i class="fas fa-heart icon-margin"></i> ${isVi ? "Quyên góp ngay" : "Donate Now"}
        </button>
      </div>
    `;

    modal.style.display = "flex";
  }

  // --- DONATION WIZARD LOGIC ---
  initDonationWizard() {
    const select = document.getElementById("donate-campaign-select");
    if (!select) return;

    // Populate campaign dropdown
    const isVi = this.currentLang === "vi";
    // Filter active campaigns only (exclude pending or rejected ones)
    const activeCampaigns = window.campaigns.filter(c => {
      const status = c.status || "active";
      return status !== "pending" && status !== "rejected";
    });

    if (activeCampaigns.length === 0) {
      select.innerHTML = `<option value="">${isVi ? "Không có chiến dịch hoạt động" : "No active campaigns"}</option>`;
      this.wizard.selectedCampaignId = "";
      this.updateCampaignPreview();
      return;
    }

    select.innerHTML = activeCampaigns.map(c => `
      <option value="${c.id}" ${c.id === this.wizard.selectedCampaignId ? "selected" : ""}>
        ${isVi ? c.titleVi : c.titleEn} (${isVi ? c.charityVi : c.charityEn})
      </option>
    `).join("");

    if (!this.wizard.selectedCampaignId || !activeCampaigns.some(c => c.id === this.wizard.selectedCampaignId)) {
      this.wizard.selectedCampaignId = activeCampaigns[0].id;
    }

    // Explicitly set the select dropdown's value to match state
    select.value = this.wizard.selectedCampaignId;

    this.updateWizardStepUI();
    this.updateUSDConversion();
    this.updateWizardWalletBalance();
    this.updateCampaignPreview();
  }

  updateCampaignPreview() {
    const previewEl = document.getElementById("donate-campaign-preview");
    if (!previewEl) return;

    const camp = window.campaigns.find(c => c.id === this.wizard.selectedCampaignId);
    if (!camp) {
      previewEl.innerHTML = "";
      return;
    }

    const isVi = this.currentLang === "vi";
    const percent = Math.min(100, Math.round((camp.raisedUSD / camp.targetUSD) * 100));
    
    const descVi = camp.descriptionVi || camp.descVi || "";
    const descEn = camp.descriptionEn || camp.descEn || "";
    const displayDesc = isVi ? descVi : descEn;
    const slicedDesc = displayDesc.length > 110 ? displayDesc.slice(0, 110) + "..." : displayDesc;
    
    previewEl.innerHTML = `
      <div style="background: rgba(197, 168, 128, 0.05); border: 1px solid var(--border-color); padding: 12px; border-radius: var(--radius-sm); font-size: 0.8rem; display: flex; flex-direction: column; gap: 8px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="color: var(--primary); font-family: var(--font-heading);">${isVi ? camp.charityVi : camp.charityEn}</strong>
          <span class="compliance-stamp verified" style="font-size:0.65rem; padding: 2px 6px;"><i class="fas fa-shield-check"></i> ${isVi ? "Đã xác thực" : "Verified"}</span>
        </div>
        <p style="margin: 0; color: var(--text-muted); line-height: 1.4; font-size:0.75rem;">${slicedDesc}</p>
        <div style="display:flex; justify-content:space-between; font-size:0.75rem; color:var(--text-dark); font-weight:600; margin-top:4px;">
          <span>$${camp.raisedUSD.toLocaleString()} / $${camp.targetUSD.toLocaleString()}</span>
          <span>${percent}%</span>
        </div>
        <div style="height:5px; background:var(--bg-gray-dark); border-radius:3px; overflow:hidden;">
          <div style="width:${percent}%; height:100%; background:var(--accent-gold); border-radius:3px;"></div>
        </div>
      </div>
    `;
  }

  startDonation(campaignId) {
    this.wizard.selectedCampaignId = campaignId;
    this.wizard.step = 1;
    window.location.hash = "#donate";
    this.initDonationWizard();
  }

  updateWizardStepUI() {
    // Hide and show the widget steps based on current step
    document.querySelectorAll(".widget-form-step").forEach((form, idx) => {
      if (idx + 1 === this.wizard.step) {
        form.classList.add("active");
        form.style.display = "flex";
      } else {
        form.classList.remove("active");
        form.style.display = "none";
      }
    });

    const prevBtn = document.getElementById("btn-wizard-prev");
    const nextBtn = document.getElementById("btn-wizard-next");
    const payBtn = document.getElementById("btn-wizard-pay");

    if (this.wizard.step === 1) {
      if (prevBtn) prevBtn.style.display = "none";
      if (nextBtn) nextBtn.style.display = "inline-block";
      if (payBtn) payBtn.style.display = "none";
    } else if (this.wizard.step === 2) {
      if (prevBtn) prevBtn.style.display = "inline-block";
      if (nextBtn) nextBtn.style.display = "inline-block";
      if (payBtn) payBtn.style.display = "none";
    } else if (this.wizard.step === 3) {
      if (prevBtn) prevBtn.style.display = "inline-block";
      if (nextBtn) nextBtn.style.display = "none";
      if (payBtn) payBtn.style.display = "inline-block";
      
      this.renderPaySummary();
    }
  }

  wizardNext() {
    if (this.wizard.step === 1) {
      const select = document.getElementById("donate-campaign-select");
      if (select) this.wizard.selectedCampaignId = select.value;
      this.wizard.step = 2;
    } else if (this.wizard.step === 2) {
      const amountInput = document.getElementById("donate-coin-amount");
      const nameInput = document.getElementById("donate-donor-name");
      const emailInput = document.getElementById("donate-donor-email");

      const amount = parseFloat(amountInput.value) || 0;
      if (amount <= 0) {
        alert(this.currentLang === "vi" ? "Vui lòng nhập số tiền quyên góp lớn hơn 0." : "Please enter a donation amount greater than 0.");
        return;
      }

      const email = emailInput.value.trim();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailPattern.test(email)) {
        alert(this.currentLang === "vi" ? "Vui lòng điền email hợp lệ để nhận biên lai thuế." : "Please enter a valid email to receive your tax receipt.");
        return;
      }

      const messageInput = document.getElementById("donate-donor-message");
      this.wizard.supportMessage = messageInput ? messageInput.value.trim() : "";

      this.wizard.amountCrypto = amount;
      this.wizard.donorName = nameInput.value.trim() || "Anonymous";
      this.wizard.donorEmail = email;
      this.wizard.step = 3;
    }
    
    this.updateWizardStepUI();
  }

  wizardPrev() {
    if (this.wizard.step > 1) {
      this.wizard.step--;
      this.updateWizardStepUI();
    }
  }

  renderPaySummary() {
    const isVi = this.currentLang === "vi";
    const summaryContainer = document.getElementById("payment-summary-box");
    if (!summaryContainer) return;

    const camp = window.campaigns.find(c => c.id === this.wizard.selectedCampaignId);
    const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : "";
    const rate = this.cryptoPrices[this.wizard.selectedCoin] || 1.0;
    const usdVal = this.wizard.amountCrypto * rate;

    let gas = "0.0003 ETH";
    if (this.wizard.selectedCoin === "SOL") gas = "0.00005 SOL";
    if (this.wizard.selectedCoin === "BTC") gas = "0.00002 BTC";
    if (this.wizard.selectedCoin === "USDC" || this.wizard.selectedCoin === "USDT") gas = "2.50 USD";

    summaryContainer.innerHTML = `
      <div class="widget-summary-item">
        <span>${isVi ? "Chiến dịch" : "Campaign"}:</span>
        <strong style="text-align: right; max-width: 60%;">${campTitle}</strong>
      </div>
      <div class="widget-summary-item">
        <span>${isVi ? "Số lượng" : "Crypto"}:</span>
        <strong>${this.wizard.amountCrypto} ${this.wizard.selectedCoin}</strong>
      </div>
      <div class="widget-summary-item">
        <span>${isVi ? "Giá trị quy đổi" : "USD Value"}:</span>
        <strong style="color: var(--primary);">$${usdVal.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}</strong>
      </div>
      <div class="widget-summary-item">
        <span>${isVi ? "Phí Gas" : "Gas Fee"}:</span>
        <span style="opacity: 0.8;">~ ${gas}</span>
      </div>
      <div class="widget-summary-item total">
        <span>${isVi ? "Nhà tài trợ" : "Donor"}:</span>
        <span>${this.wizard.donorName}</span>
      </div>
    `;
  }

  executeDonation() {
    if (this.isExecutingTx) return;
    this.isExecutingTx = true;
    
    const payBtn = document.getElementById("btn-wizard-pay");
    if (payBtn) payBtn.disabled = true;

    const isVi = this.currentLang === "vi";
    
    const resetTxState = () => {
      this.isExecutingTx = false;
      if (payBtn) payBtn.disabled = false;
    };

    // Check if wallet connected
    if (!window.wallet.isConnected) {
      alert(isVi ? "Vui lòng kết nối ví Web3 của bạn!" : "Please connect your Web3 wallet first!");
      document.getElementById("wallet-modal").style.display = "flex";
      resetTxState();
      return;
    }

    // Check if blacklisted
    const blacklist = JSON.parse(localStorage.getItem("chainhope_blacklist") || "[]");
    if (blacklist.includes(window.wallet.address.toLowerCase())) {
      alert(isVi 
        ? "Ví của bạn đã bị đình chỉ hoạt động bởi Quản trị viên hệ thống!"
        : "Your wallet has been suspended by the System Administrator!");
      resetTxState();
      return;
    }
    const camp = window.campaigns.find(c => c.id === this.wizard.selectedCampaignId);
    if (camp && blacklist.includes(camp.walletAddress.toLowerCase())) {
      alert(isVi 
        ? "Địa chỉ ví nhận của chiến dịch này đã bị đình chỉ hoạt động!"
        : "The receiving wallet address of this campaign has been suspended!");
      resetTxState();
      return;
    }

    // Check balance
    const balance = window.wallet.balances[this.wizard.selectedCoin] || 0;
    if (balance < this.wizard.amountCrypto) {
      alert(isVi 
        ? `Số dư không đủ! Số dư hiện tại: ${balance} ${this.wizard.selectedCoin}. Vui lòng nạp thêm qua Faucet.` 
        : `Insufficient balance! Current: ${balance} ${this.wizard.selectedCoin}. Please click Faucet to add funds.`);
      resetTxState();
      return;
    }

    // Open transaction modal
    const modal = document.getElementById("tx-confirm-modal");
    if (!modal) {
      resetTxState();
      return;
    }
    modal.style.display = "flex";

    // Setup initial confirmation screens
    const loadingView = document.getElementById("tx-loading-view");
    const successView = document.getElementById("tx-success-view");
    loadingView.style.display = "flex";
    successView.style.display = "none";

    const progressText = document.getElementById("tx-confirm-progress");
    const confirmDesc = document.getElementById("tx-confirm-desc");
    
    if (progressText) progressText.textContent = "0/3";
    if (confirmDesc) confirmDesc.textContent = isVi ? "Đang chờ ký giao dịch trên ví..." : "Waiting for transaction signing on wallet...";

    let steps = 0;
    const interval = setInterval(() => {
      steps++;
      if (steps === 1) {
        if (progressText) progressText.textContent = "1/3";
        if (confirmDesc) confirmDesc.textContent = isVi ? "Giao dịch đã được phát sóng lên mạng lưới..." : "Transaction broadcasted to network...";
      } else if (steps === 2) {
        if (progressText) progressText.textContent = "2/3";
        if (confirmDesc) confirmDesc.textContent = isVi ? "Đang chờ thợ đào xác nhận khối..." : "Waiting for miners block confirmation...";
      } else if (steps === 3) {
        clearInterval(interval);
        
        // Finalize transaction
        const rate = this.cryptoPrices[this.wizard.selectedCoin] || 1.0;
        const usdVal = this.wizard.amountCrypto * rate;

        // Deduct balance
        window.wallet.deduct(this.wizard.selectedCoin, this.wizard.amountCrypto);

        // Add to campaign raised amount
        if (camp) {
          camp.raisedUSD += usdVal;
          localStorage.setItem("donor_campaigns", JSON.stringify(window.campaigns));
        }

        // Add new blockchain ledger transaction
        const txObj = window.explorer.addTransaction(
          window.wallet.address, 
          camp ? camp.walletAddress : "0xCharityPool", 
          this.wizard.selectedCampaignId, 
          this.wizard.selectedCoin, 
          this.wizard.amountCrypto, 
          usdVal,
          null,
          this.wizard.supportMessage || ""
        );

        // Append user email to transaction for retrieval in donor dashboard
        const currUser = window.auth.getCurrentUser();
        txObj.donorEmail = currUser ? currUser.email : (this.wizard.donorEmail || "anonymous@chainhope.org");
        window.explorer.saveToStorage();

        // Show Success screen
        loadingView.style.display = "none";
        successView.style.display = "flex";

        const hashEl = document.getElementById("success-tx-hash");
        if (hashEl) hashEl.textContent = txObj.txHash;

        // Set action for receipt download
        const receiptBtn = document.getElementById("btn-download-receipt-act");
        if (receiptBtn) {
          receiptBtn.onclick = () => this.downloadTaxReceipt(txObj);
        }

        // Set action for tracking
        const trackBtn = document.getElementById("btn-track-tx-act");
        if (trackBtn) {
          trackBtn.onclick = () => {
            modal.style.display = "none";
            window.location.hash = "#explorer";
            this.showTxDetails(txObj.txHash);
          };
        }

        // Trigger confetti
        if (typeof confetti === "function") {
          confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
        }
        
        this.renderStats();

        // Reset state guard and re-enable button
        this.isExecutingTx = false;
        if (payBtn) payBtn.disabled = false;
      }
    }, 2000);
  }

  downloadTaxReceipt(tx) {
    const isVi = this.currentLang === "vi";
    const camp = window.campaigns.find(c => c.id === tx.campaignId);
    const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : "";
    const charity = camp ? (isVi ? camp.charityVi : camp.charityEn) : "";
    const date = new Date(tx.timestamp).toLocaleString();
    const donorName = tx.donor === "Anonymous" ? (isVi ? "Nhà tài trợ ẩn danh" : "Anonymous Supporter") : (this.wizard.donorName || "Supporter");
    const donorEmail = tx.donorEmail || this.wizard.donorEmail || "N/A";

    const receiptText = `
========================================================================
             BIÊN LAI KHẤU TRỪ THUẾ QUYÊN GÓP CRYPTO (GIẢ LẬP)
                 CRYPTO DONATION TAX-DEDUCTIBLE RECEIPT
========================================================================

Mã băm giao dịch (TxHash): ${tx.txHash}
Thời gian (Timestamp):    ${date}
Số khối (Block Height):    #${tx.blockNumber || 18564720}
Trạng thái (Status):       XÁC NHẬN TRÊN CHUỒI / CONFIRMED ON-CHAIN

------------------------ THÔNG TIN NHÀ TÀI TRỢ ------------------------
Tên nhà tài trợ (Donor):  ${donorName}
Địa chỉ ví gửi (From):    ${tx.donor}
Email đăng ký nhận:       ${donorEmail}

------------------------ THÔNG TIN QUYÊN GÓP -------------------------
Đồng coin quyên góp:      ${tx.coin}
Số lượng (Amount Crypto): ${tx.amountCrypto} ${tx.coin}
Tỷ giá thời điểm gửi:     $${(tx.amountUSD / tx.amountCrypto).toLocaleString("en-US", {maximumFractionDigits: 2})} USD / ${tx.coin}
Giá trị quy đổi (USD):    $${tx.amountUSD.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})} USD

------------------------ TỔ CHỨC TIẾP NHẬN --------------------------
Tổ chức từ thiện:         ${charity}
Chiến dịch thụ hưởng:     ${campTitle}
Ví nhận của tổ chức (To): ${tx.recipient}

------------------------ LỜI NHẮN ỦNG HỘ / MESSAGE ----------------------
Lời nhắn:                 ${tx.supportMessage || (isVi ? "Không có" : "None")}

------------------------ CHỮ KÝ SỐ XÁC THỰC / DIGITAL SIGNATURE ---------
Chữ ký số (Digital Sign): SHA256-RSA.${tx.txHash.slice(0, 20).toUpperCase()}...

------------------------------------------------------------------------
* Đây là biên lai được tạo tự động bởi hệ thống ChainHope
& Tracking Platform nhằm mục đích chứng minh đóng góp từ thiện.
Mã băm giao dịch là minh chứng không thể thay đổi trên sổ cái Blockchain.

Cảm ơn tấm lòng vàng của bạn! Thank you for your generosity!
========================================================================
    `;

    // Download text file
    const blob = new Blob([receiptText], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Bien-lai-thue-crypto-${tx.txHash.slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // --- EXPLORER LEDGER LOGIC ---
  renderExplorerLedger() {
    const isVi = this.currentLang === "vi";
    const tbody = document.getElementById("explorer-ledger-rows");
    if (!tbody) return;

    const searchInput = document.getElementById("explorer-search-input");
    if (searchInput && !searchInput.dataset.listenerSet) {
      searchInput.addEventListener("input", () => this.renderExplorerLedger());
      searchInput.dataset.listenerSet = "true";
    }

    const query = searchInput ? searchInput.value : "";
    const list = window.explorer.search(query);

    let rows = list.map(tx => {
      const camp = window.campaigns.find(c => c.id === tx.campaignId);
      const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : (tx.campaignId || "Quyên góp");
      const date = new Date(tx.timestamp).toLocaleTimeString() + " " + new Date(tx.timestamp).toLocaleDateString();
      
      const statusText = isVi 
        ? translations.vi["status" + tx.status.charAt(0).toUpperCase() + tx.status.slice(1)]
        : translations.en["status" + tx.status.charAt(0).toUpperCase() + tx.status.slice(1)];

      const donorLabel = tx.donor === "Anonymous" ? (isVi ? "Ẩn danh" : "Anonymous") : `${tx.donor.slice(0,6)}...${tx.donor.slice(-4)}`;

      return `
        <tr onclick="app.showTxDetails('${tx.txHash}')">
          <td><code class="tx-hash-link">${tx.txHash.slice(0, 12)}...</code></td>
          <td>${date}</td>
          <td><code>${donorLabel}</code></td>
          <td><code>${tx.recipient.slice(0,6)}...${tx.recipient.slice(-4)}</code></td>
          <td><strong>${tx.amountCrypto} ${tx.coin}</strong> <span class="subval-gray">($${tx.amountUSD.toLocaleString("en-US", {maximumFractionDigits: 0})})</span></td>
          <td><span class="status-badge ${tx.status}">${statusText}</span></td>
        </tr>
      `;
    }).join("");

    if (list.length === 0) {
      rows = `<tr><td colspan="6" class="empty-state-table">${isVi ? "Không tìm thấy giao dịch nào tương thích." : "No transactions match your search."}</td></tr>`;
    }

    tbody.innerHTML = rows;
  }

  showTxDetails(hash) {
    const isVi = this.currentLang === "vi";
    const tx = window.explorer.getByHash(hash);
    if (!tx) return;

    const modal = document.getElementById("tx-detail-modal");
    const container = document.getElementById("tx-detail-modal-content");
    if (!modal || !container) return;

    const camp = window.campaigns.find(c => c.id === tx.campaignId);
    const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : "";
    const charity = camp ? (isVi ? camp.charityVi : camp.charityEn) : "";
    const date = new Date(tx.timestamp).toLocaleString();
    const block = tx.blockNumber || 18564720;
    const gas = tx.gasUsed || 21000;

    let allocHTML = "";
    if (tx.allocation) {
      const allocKeys = Object.keys(tx.allocation);
      allocHTML = allocKeys.map(key => {
        const percent = tx.allocation[key];
        const valUSD = (tx.amountUSD * percent) / 100;
        
        let label = key;
        if (key === "food") label = isVi ? "Mua lương thực, gạo và nước uống" : "Emergency food and clean water supplies";
        if (key === "medical") label = isVi ? "Thiết bị y tế, thuốc men cấp cứu" : "Emergency medicine and first-aid kits";
        if (key === "shelter" || key === "logistics") label = isVi ? "Vận chuyển và sửa sang nhà cửa" : "Logistical support and temporary shelter";
        if (key === "seedlings") label = isVi ? "Mua cây giống cây xanh gỗ lớn" : "Large native hardwood seedlings";
        if (key === "labor") label = isVi ? "Chi trả công chăm sóc cho kiểm lâm địa phương" : "Wages for forest rangers";
        if (key === "transport") label = isVi ? "Vận tải cây giống và vật tư" : "Seedling transport and logistics";
        if (key === "filters") label = isVi ? "Lắp ráp máy lọc nước công nghiệp" : "Industrial filter assembly";
        if (key === "drilling") label = isVi ? "Khảo sát địa chất và giếng khoan" : "Geological survey & well drilling";
        if (key === "testing") label = isVi ? "Kiểm định nguồn nước đạt chuẩn y tế" : "Water testing & verification";
        if (key === "scholarships") label = isVi ? "Chi trả học phí cho sinh viên lập trình" : "Solidity coding course tuition funding";
        if (key === "servers") label = isVi ? "Hỗ trợ máy chủ học tập và hạ tầng mạng" : "Laptops, servers & network infra setup";

        return `
          <div class="allocation-bar-row">
            <div class="alloc-bar-lbl" style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom: 4px;">
              <span>${label} (${percent}%)</span>
              <strong style="color: var(--primary);">$${valUSD.toLocaleString("en-US", {maximumFractionDigits: 0})}</strong>
            </div>
            <div class="charity-progress-bar" style="height: 5px; margin-bottom: 10px;">
              <div class="charity-progress-fill" style="width: ${percent}%;"></div>
            </div>
          </div>
        `;
      }).join("");
    }

    container.innerHTML = `
      <h2 style="margin-top: 0; color: var(--bg-navy); display:flex; align-items:center; gap: 8px;">
        <i class="fas fa-cube" style="color: var(--primary);"></i> 
        ${isVi ? "Chi tiết giao dịch Blockchain" : "Blockchain Transaction Details"}
      </h2>
      <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 15px 0;">

      <div class="details-list" style="display:flex; flex-direction:column; gap:10px; font-size:0.9rem;">
        <div class="detail-item-row" style="display:flex; justify-content:space-between; border-bottom: 1px solid var(--border-color); padding-bottom:8px;">
          <span style="color:var(--text-muted);">${isVi ? "Mã giao dịch (TxHash)" : "Transaction Hash"}:</span>
          <code class="selectable" style="color: var(--primary); word-break: break-all; max-width:65%; text-align:right;">${tx.txHash}</code>
        </div>
        <div class="detail-item-row" style="display:flex; justify-content:space-between; border-bottom: 1px solid var(--border-color); padding-bottom:8px;">
          <span style="color:var(--text-muted);">${isVi ? "Trạng thái khối" : "Status"}:</span>
          <span class="status-badge ${tx.status}">${isVi ? (tx.status === 'allocated' ? "Đã phân bổ nguồn vốn" : "Đã xác nhận") : (tx.status === 'allocated' ? "Capital Allocated" : "Confirmed")}</span>
        </div>
        <div class="detail-item-row" style="display:flex; justify-content:space-between; border-bottom: 1px solid var(--border-color); padding-bottom:8px;">
          <span style="color:var(--text-muted);">${isVi ? "Số khối (Block)" : "Block Height"}:</span>
          <span>#${block.toLocaleString()}</span>
        </div>
        <div class="detail-item-row" style="display:flex; justify-content:space-between; border-bottom: 1px solid var(--border-color); padding-bottom:8px;">
          <span style="color:var(--text-muted);">${isVi ? "Thời gian" : "Timestamp"}:</span>
          <span>${date}</span>
        </div>
        <div class="detail-item-row" style="display:flex; justify-content:space-between; border-bottom: 1px solid var(--border-color); padding-bottom:8px;">
          <span style="color:var(--text-muted);">${isVi ? "Ví gửi (From)" : "Sender Wallet"}:</span>
          <code class="selectable" style="font-family: monospace;">${tx.donor}</code>
        </div>
        <div class="detail-item-row" style="display:flex; justify-content:space-between; border-bottom: 1px solid var(--border-color); padding-bottom:8px;">
          <span style="color:var(--text-muted);">${isVi ? "Ví tổ chức (To)" : "Charity Wallet"}:</span>
          <code class="selectable" style="font-family: monospace;">${tx.recipient}</code>
        </div>
        <div class="detail-item-row" style="display:flex; justify-content:space-between; border-bottom: 1px solid var(--border-color); padding-bottom:8px;">
          <span style="color:var(--text-muted);">${isVi ? "Chiến dịch" : "Campaign"}:</span>
          <strong>${campTitle} (${charity})</strong>
        </div>
        <div class="detail-item-row" style="display:flex; justify-content:space-between; border-bottom: 1px solid var(--border-color); padding-bottom:8px;">
          <span style="color:var(--text-muted);">${isVi ? "Số tiền chuyển đi" : "Amount Transferred"}:</span>
          <strong>${tx.amountCrypto} ${tx.coin} <span style="color:var(--success); font-weight: normal; margin-left: 5px;">($${tx.amountUSD.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})} USD)</span></strong>
        </div>
        <div class="detail-item-row" style="display:flex; justify-content:space-between; border-bottom: 1px solid var(--border-color); padding-bottom:8px;">
          <span style="color:var(--text-muted);">${isVi ? "Phí Gas" : "Gas Used"}:</span>
          <span style="opacity:0.7;">${gas.toLocaleString()} units</span>
        </div>
        ${tx.supportMessage ? `
        <div class="detail-item-row" style="display:flex; flex-direction:column; gap:4px; border-bottom: 1px solid var(--border-color); padding-bottom:8px; align-items: flex-start;">
          <span style="color:var(--text-muted);">${isVi ? "Lời nhắn ủng hộ" : "Support Message"}:</span>
          <p style="margin: 4px 0 0 0; font-style: italic; background: rgba(197,168,128,0.08); padding: 8px 12px; border-radius: var(--radius-sm); border: 1px solid rgba(197,168,128,0.2); width:100%; font-size:0.85rem; color:var(--primary); line-height:1.4;">
            "${this.escapeHTML(tx.supportMessage)}"
          </p>
        </div>
        ` : ""}
      </div>

      <h3 style="margin: 20px 0 10px 0; color: var(--bg-navy); font-size:1.05rem;"><i class="fas fa-route icon-margin" style="color:var(--primary);"></i> ${isVi ? translations.vi.txDetailAllocationTitle : translations.en.txDetailAllocationTitle}</h3>
      <p style="margin: 0 0 12px 0; font-size: 0.85rem; opacity: 0.8; line-height: 1.4;">
        ${isVi ? translations.vi.txDetailAllocationDesc : translations.en.txDetailAllocationDesc}
      </p>

      <!-- Visualized Node Connections -->
      <div class="tx-visual-flow">
        <div class="flow-node active">
          <div class="flow-node-icon"><i class="fas fa-user"></i></div>
          <div>Donor</div>
          <small class="flow-node-status">${isVi ? "Đã gửi" : "Sent"}</small>
        </div>
        <div class="flow-node-line active"></div>
        <div class="flow-node active">
          <div class="flow-node-icon"><i class="fas fa-file-invoice"></i></div>
          <div>Contract</div>
          <small class="flow-node-status">${isVi ? "Đã khóa" : "Locked"}</small>
        </div>
        <div class="flow-node-line active"></div>
        <div class="flow-node active">
          <div class="flow-node-icon"><i class="fas fa-sync"></i></div>
          <div>Swap Pool</div>
          <small class="flow-node-status">${isVi ? "Đã đổi USD" : "Converted"}</small>
        </div>
        <div class="flow-node-line ${tx.status === 'allocated' ? 'active' : ''}"></div>
        <div class="flow-node ${tx.status === 'allocated' ? 'active' : ''}">
          <div class="flow-node-icon"><i class="fas fa-people-carry"></i></div>
          <div>Beneficiary</div>
          <small class="flow-node-status">${tx.status === 'allocated' ? (isVi ? "Đã giao" : "Allocated") : (isVi ? "Đang xử lý" : "Processing")}</small>
        </div>
      </div>

      <!-- Specific Allocation Progress bars -->
      <div class="allocation-chart-list">
        ${allocHTML}
      </div>

      <div style="margin-top: 25px; text-align: right; display:flex; justify-content:flex-end; gap:10px;">
        <button class="secondary-btn" onclick="app.downloadTaxReceipt(${JSON.stringify(tx).replace(/"/g, '&quot;')})" style="padding:10px 18px; font-size:0.85rem;">
          <i class="fas fa-file-invoice icon-margin"></i> ${isVi ? "Biên lai thuế" : "Tax Receipt"}
        </button>
        <button class="primary-btn" onclick="document.getElementById('tx-detail-modal').style.display='none'" style="padding:10px 18px; font-size:0.85rem;">
          ${isVi ? "Đóng" : "Close"}
        </button>
      </div>
    `;

    modal.style.display = "flex";
  }
}

// Instantiation global
window.app = new PlatformApp();
window.addEventListener("DOMContentLoaded", () => {
  window.app.init();
});
