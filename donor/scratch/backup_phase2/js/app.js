// js/app.js

class PlatformApp {
  constructor() {
    this.currentLang = localStorage.getItem("donor_lang") || "vi";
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

  async init() {
    window.currentLang = this.currentLang;
    
    // Map of locations for campaigns
    window.locationMap = {
      "disaster-relief-yagi": { vi: "Tỉnh Lào Cai, Việt Nam", en: "Lao Cai Province, Vietnam" },
      "disaster-relief-ojb": { vi: "Hồ Chí Minh, Việt Nam", en: "Ho Chi Minh City, Vietnam" },
      "disaster-relief-chabad": { vi: "Khánh Hòa, Việt Nam", en: "Khanh Hoa, Vietnam" },
      "reforestation-tay-nguyen": { vi: "Gia Lai & Đắk Lắk, Việt Nam", en: "Gia Lai & Dak Lak, Vietnam" },
      "wildlife-rescue-refuge": { vi: "Tỉnh Lâm Đồng, Việt Nam", en: "Lam Dong Province, Vietnam" },
      "city-clean-sustainability": { vi: "Hà Nội, Việt Nam", en: "Hanoi, Vietnam" },
      "clean-water-schools": { vi: "Mường Nhé, Điện Biên, Việt Nam", en: "Muong Nhe, Dien Bien, Vietnam" },
      "pediatric-hospice-care": { vi: "Đà Nẵng, Việt Nam", en: "Da Nang, Vietnam" },
      "health-mobility-upward": { vi: "Cần Thơ, Việt Nam", en: "Can Tho, Vietnam" },
      "blockchain-scholarships": { vi: "Hà Nội & TP. HCM, Việt Nam", en: "Hanoi & HCMC, Vietnam" },
      "trickle-up-livelihood": { vi: "Tây Nguyên, Việt Nam", en: "Central Highlands, Vietnam" },
      "youth-education-ryse": { vi: "Bình Dương, Việt Nam", en: "Binh Duong, Vietnam" },
      "human-rights-ozone-house": { vi: "Hồ Chí Minh, Việt Nam", en: "Ho Chi Minh City, Vietnam" },
      "native-veterans-assistance": { vi: "Quảng Trị, Việt Nam", en: "Quang Tri, Vietnam" },
      "support-disabled-brightstone": { vi: "Thừa Thiên Huế, Việt Nam", en: "Thua Thien Hue, Vietnam" },
      "arts-culture-museum": { vi: "Tỉnh Thừa Thiên Huế, Việt Nam", en: "Hue, Vietnam" },
      "arts-liberty-foundation": { vi: "Hà Nội, Việt Nam", en: "Hanoi, Vietnam" },
      "arts-communities-ireland": { vi: "Camphill, Ireland", en: "Camphill, Ireland" }
    };
    
    // Load Campaigns (with localStorage persistence)
    const savedCampaigns = localStorage.getItem("donor_campaigns");
    if (savedCampaigns) {
      const parsed = JSON.parse(savedCampaigns);
      if (parsed.length < window.defaultCampaigns.length) {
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
    
    // Live Price Feed
    await this.fetchCryptoPrices();
    setInterval(() => this.fetchCryptoPrices(), 60000); // update every 1 minute
    
    // Initialize Submodules
    window.dashboard.init();
    
    // Setup general listeners
    this.setupUIEventListeners();
    
    // First load layout routing & language translation
    this.handleRouting();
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
        
        const isVi = this.currentLang === "vi";
        const blocked = JSON.parse(localStorage.getItem("donor_blocked_wallets") || "[]");
        if (blocked.includes(window.wallet.address.toLowerCase())) {
          window.wallet.disconnect();
          alert(isVi ? "Tài khoản địa chỉ ví này đã bị quản trị viên khóa do vi phạm chính sách." : "This wallet address has been suspended by the administrator for policy violations.");
          return;
        }

        // Show success connection alert
        alert(isVi ? "Kết nối ví ảo thành công! Số dư đã được nạp thử nghiệm." : "Virtual Wallet Connected! Demo balances have been loaded.");
      });
    });

    // Modal Close Buttons
    document.querySelectorAll(".close-modal").forEach(closeBtn => {
      closeBtn.addEventListener("click", (e) => {
        e.currentTarget.closest(".modal-overlay").style.display = "none";
      });
    });

    // Faucet Trigger in Wallet state updates
    window.addEventListener("walletUpdated", (e) => {
      this.updateWalletUI(e.detail);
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

  handleRouting() {
    const hash = window.location.hash || "#home";
    
    // Remove active class from all sections & nav items
    document.querySelectorAll(".page-section").forEach(s => s.classList.remove("active"));
    document.querySelectorAll("nav ul li a").forEach(a => a.classList.remove("active"));

    // Activate selected section
    const targetSection = document.querySelector(hash);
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

    // Display first 6 campaigns
    const list = window.campaigns.slice(0, 6);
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

    let filtered = window.campaigns;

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

    return `
      <div class="charity-card">
        <div class="charity-card-image" style="background-image: url('${c.image}'); background-size: cover; background-position: center;">
          <i class="fas ${iconClass} charity-card-placeholder-icon" style="opacity: 0.1;"></i>
          <span class="charity-card-badge">${c.category}</span>
        </div>
        <div class="charity-card-body">
          <h4 class="charity-card-org" style="color: ${accentColor};">${charity}</h4>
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
    const container =     const location = isVi ? (window.locationMap[c.id]?.vi || "Việt Nam") : (window.locationMap[c.id]?.en || "Vietnam");
    const myTxs = window.transactions.filter(t => t.campaignId === c.id);
    let txsHTML = "";
    if (myTxs.length === 0) {
      txsHTML = `<p style="font-size:0.82rem; color:var(--text-muted); margin: 0;">${isVi ? "Chưa có giao dịch quyên góp nào." : "No donation transactions yet."}</p>`;
    } else {
      txsHTML = myTxs.map(t => {
        const donorLabel = t.donor === "Anonymous" || t.donor === "Khách vô danh" ? (isVi ? "Ẩn danh" : "Anonymous") : `${t.donor.slice(0,6)}...${t.donor.slice(-4)}`;
        return `
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.82rem; border-bottom: 1px solid var(--border-color); padding: 6px 0;">
            <span><code style="font-family:monospace; color:var(--primary); cursor:pointer;" onclick="document.getElementById('charity-detail-modal').style.display='none'; app.showTxDetails('${t.txHash}')">${t.txHash.slice(0, 10)}...</code></span>
            <span><code>${donorLabel}</code></span>
            <strong style="color:var(--success);">$${t.amountUSD.toLocaleString()} USD</strong>
          </div>
        `;
      }).join("");
    }

    container.innerHTML = `
      <div style="height: 180px; width: calc(100% + 70px); margin: -35px -35px 25px -35px; background-image: url('${c.image}'); background-size: cover; background-position: center; border-bottom: 1px solid var(--border-color); position: relative;">
        <span class="charity-card-badge" style="top: 20px; left: 25px;">${c.category}</span>
      </div>
      <h2 style="margin-top: 0; color: var(--primary); font-family: var(--font-heading); font-size: 1.5rem; line-height: 1.3;">${isVi ? c.titleVi : c.titleEn}</h2>
      <h4 style="color: var(--accent-gold); margin: 4px 0 8px 0; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em;">${isVi ? c.charityVi : c.charityEn}</h4>
      
      <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 20px; display:flex; align-items:center; gap: 5px;">
        <i class="fas fa-map-marker-alt" style="color: var(--accent-gold);"></i>
        <span>${location}</span>
      </div>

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

      <div style="background-color: var(--bg-gray); border: 1px solid var(--border-color); padding: 15px; border-radius: var(--radius-sm); display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px;">
        <div>
          <h4 style="margin: 0 0 4px 0; color: var(--primary); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.02em;"><i class="fas fa-file-invoice-dollar icon-margin" style="color: var(--accent-gold);"></i> ${isVi ? "Hồ sơ Pháp lý & Kiểm toán" : "Compliance & Audit Info"}</h4>
          <span style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4;">${isVi ? (c.orgInfoVi || "Giấy phép đang cập nhật...") : (c.orgInfoEn || "Audits updating...")}</span>
        </div>
        
        <div style="border-top: 1px solid var(--border-color); padding-top: 12px;">
          <h4 style="margin: 0 0 4px 0; color: var(--primary); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.02em;"><i class="fas fa-shield-halved icon-margin" style="color: var(--accent-gold);"></i> ${isVi ? "Thông tin địa chỉ ví nhận tài trợ" : "On-chain Wallet Address"}</h4>
          <code style="font-family: monospace; font-size: 0.78rem; word-break: break-all; color: var(--text-dark);">${c.walletAddress}</code>
        </div>
        
        <div style="border-top: 1px solid var(--border-color); padding-top: 12px;">
          <h4 style="margin: 0 0 4px 0; color: var(--primary); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.02em;"><i class="fas fa-square-check icon-margin" style="color: var(--success);"></i> ${isVi ? "Tác động thực địa được kiểm chứng" : "Verified Social Impact"}</h4>
          <span style="font-size: 0.82rem; color: var(--success); font-weight: 600;">✓ ${isVi ? c.impactVi : c.impactEn}</span>
        </div>
      </div>

      <div style="margin-bottom: 20px;">
        <h3 style="font-size: 0.95rem; font-family: var(--font-heading); font-weight: 700; color: var(--primary); margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.03em;">${isVi ? "Danh sách giao dịch gần đây" : "Recent Donations Ledger"}</h3>
        <div style="max-height: 120px; overflow-y: auto; border: 1px solid var(--border-color); padding: 8px 12px; border-radius: 6px; background: white;">
          ${txsHTML}
        </div>
      </div>
      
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
    select.innerHTML = window.campaigns.map(c => `
      <option value="${c.id}" ${c.id === this.wizard.selectedCampaignId ? "selected" : ""}>
        ${isVi ? c.titleVi : c.titleEn} (${isVi ? c.charityVi : c.charityEn})
      </option>
    `).join("");

    if (!this.wizard.selectedCampaignId && window.campaigns.length > 0) {
      this.wizard.selectedCampaignId = window.campaigns[0].id;
    }

    this.updateWizardStepUI();
    this.updateUSDConversion();
    this.updateWizardWalletBalance();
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
    const isVi = this.currentLang === "vi";
    
    // Check if wallet connected
    if (!window.wallet.isConnected) {
      alert(isVi ? "Vui lòng kết nối ví Web3 của bạn!" : "Please connect your Web3 wallet first!");
      document.getElementById("wallet-modal").style.display = "flex";
      return;
    }

    // Check balance
    const balance = window.wallet.balances[this.wizard.selectedCoin] || 0;
    if (balance < this.wizard.amountCrypto) {
      alert(isVi 
        ? `Số dư không đủ! Số dư hiện tại: ${balance} ${this.wizard.selectedCoin}. Vui lòng nạp thêm qua Faucet.` 
        : `Insufficient balance! Current: ${balance} ${this.wizard.selectedCoin}. Please click Faucet to add funds.`);
      return;
    }

    // Open transaction modal
    const modal = document.getElementById("tx-confirm-modal");
    if (!modal) return;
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
        const camp = window.campaigns.find(c => c.id === this.wizard.selectedCampaignId);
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
          usdVal
        );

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
      }
    }, 2000);
  }

  downloadTaxReceipt(tx) {
    const isVi = this.currentLang === "vi";
    const camp = window.campaigns.find(c => c.id === tx.campaignId);
    const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : "";
    const charity = camp ? (isVi ? camp.charityVi : camp.charityEn) : "";
    const date = new Date(tx.timestamp).toLocaleString();

    const receiptText = `
========================================================================
             BIÊN LAI KHẤU TRỪ THUẾ QUYÊN GÓP CRYPTO (GIẢ LẬP)
                 CRYPTO DONATION TAX-DEDUCTIBLE RECEIPT
========================================================================

Mã băm giao dịch (TxHash): ${tx.txHash}
Thời gian (Timestamp):    ${date}
Trạng thái (Status):       XÁC NHẬN TRÊN CHUỒI / CONFIRMED ON-CHAIN

------------------------ THÔNG TIN NHÀ TÀI TRỢ ------------------------
Tên nhà tài trợ (Donor):  ${this.wizard.donorName}
Địa chỉ ví gửi (From):    ${tx.donor}
Email đăng ký nhận:       ${this.wizard.donorEmail}

------------------------ THÔNG TIN QUYÊN GÓP -------------------------
Đồng coin quyên góp:      ${tx.coin}
Số lượng (Amount Crypto): ${tx.amountCrypto} ${tx.coin}
Tỷ giá thời điểm gửi:     $${(tx.amountUSD / tx.amountCrypto).toLocaleString("en-US", {maximumFractionDigits: 2})} USD / ${tx.coin}
Giá trị quy đổi (USD):    $${tx.amountUSD.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})} USD

------------------------ TỔ CHỨC TIẾP NHẬN --------------------------
Tổ chức từ thiện:         ${charity}
Chiến dịch thụ hưởng:     ${campTitle}
Ví nhận của tổ chức (To): ${tx.recipient}

------------------------------------------------------------------------
* Đây là biên lai được tạo tự động bởi hệ thống ChainHope
& Tracking Platform nhằm mục đích chứng minh và làm đồ án tốt nghiệp.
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

    // Check if explorer page is active
    const explorerTab = document.getElementById("explorer");
    if (explorerTab && explorerTab.classList.contains("active")) {
      this.showLiveTracker(hash);
      return;
    }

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
          <span class="status-badge ${tx.status}">
            ${isVi 
              ? translations.vi["status" + tx.status.charAt(0).toUpperCase() + tx.status.slice(1)]
              : translations.en["status" + tx.status.charAt(0).toUpperCase() + tx.status.slice(1)]
            }
          </span>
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
      </div>

      <h3 style="margin: 20px 0 10px 0; color: var(--bg-navy); font-size:1.05rem;"><i class="fas fa-route icon-margin" style="color:var(--primary);"></i> ${isVi ? "Quy trình theo dõi dòng tiền 5 bước" : "5-Step Donation Flow Tracking"}</h3>

      <!-- 5-Step Stepper in Modal -->
      <div class="tx-visual-flow" style="padding: 15px 0;">
        <div class="flow-node active">
          <div class="flow-node-icon"><i class="fas fa-wallet" style="font-size:0.85rem;"></i></div>
          <div style="font-size:0.7rem;">Donor</div>
          <small class="flow-node-status" style="font-size:0.6rem;">Sent</small>
        </div>
        <div class="flow-node-line active"></div>
        <div class="flow-node active">
          <div class="flow-node-icon"><i class="fas fa-file-signature" style="font-size:0.85rem;"></i></div>
          <div style="font-size:0.7rem;">Contract</div>
          <small class="flow-node-status" style="font-size:0.6rem;">Signed</small>
        </div>
        <div class="flow-node-line ${tx.status !== 'confirmed' ? 'active' : ''}"></div>
        <div class="flow-node ${tx.status !== 'confirmed' ? 'active' : ''}">
          <div class="flow-node-icon"><i class="fas fa-university" style="font-size:0.85rem;"></i></div>
          <div style="font-size:0.7rem;">Wallet</div>
          <small class="flow-node-status" style="font-size:0.6rem;">${tx.status !== 'confirmed' ? 'Received' : 'Pending'}</small>
        </div>
        <div class="flow-node-line ${(tx.status === 'disbursed' || tx.status === 'completed') ? 'active' : ''}"></div>
        <div class="flow-node ${(tx.status === 'disbursed' || tx.status === 'completed') ? 'active' : ''}">
          <div class="flow-node-icon"><i class="fas fa-hand-holding-usd" style="font-size:0.85rem;"></i></div>
          <div style="font-size:0.7rem;">Released</div>
          <small class="flow-node-status" style="font-size:0.6rem;">${(tx.status === 'disbursed' || tx.status === 'completed') ? 'Released' : 'Pending'}</small>
        </div>
        <div class="flow-node-line ${tx.status === 'completed' ? 'active' : ''}"></div>
        <div class="flow-node ${tx.status === 'completed' ? 'active' : ''}">
          <div class="flow-node-icon"><i class="fas fa-home" style="font-size:0.85rem;"></i></div>
          <div style="font-size:0.7rem;">Beneficiary</div>
          <small class="flow-node-status" style="font-size:0.6rem;">${tx.status === 'completed' ? 'Verified' : 'Pending'}</small>
        </div>
      </div>

      <!-- Specific Allocation Progress bars -->
      <div class="allocation-chart-list">
        <h4 style="margin: 10px 0 5px 0; font-size:0.85rem; color:var(--primary);">${isVi ? "Mục tiêu phân bổ ngân quỹ:" : "Fund Allocations:"}</h4>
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

  showLiveTracker(hash) {
    const isVi = this.currentLang === "vi";
    const tx = window.explorer.getByHash(hash);
    if (!tx) return;

    const panel = document.getElementById("live-tracker-panel");
    if (!panel) return;

    panel.style.display = "block";
    this.renderTrackerFlow(panel, tx, isVi);
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  renderTrackerFlow(container, tx, isVi) {
    const camp = window.campaigns.find(c => c.id === tx.campaignId);
    const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : tx.campaignId;
    const charity = camp ? (isVi ? camp.charityVi : camp.charityEn) : "Tổ chức từ thiện";

    const s = tx.status;
    const isDonorActive = true;
    const isContractActive = true;
    const isWalletActive = (s === "allocated" || s === "disbursed" || s === "completed");
    const isReleasedActive = (s === "disbursed" || s === "completed");
    const isBeneficiaryActive = (s === "completed");

    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 12px;">
        <h3 style="margin:0; font-size:1.15rem; color:var(--primary); font-family: var(--font-heading);">
          <i class="fas fa-route icon-margin"></i> ${isVi ? "HỆ THỐNG TRUY VẾT DÒNG TIỀN NỀN TẢNG" : "ON-CHAIN DONATION FLOW TRACKER"}
        </h3>
        <button class="secondary-btn" onclick="document.getElementById('live-tracker-panel').style.display='none'" style="padding: 6px 12px; font-size: 0.8rem; border-color:var(--border-color); margin:0;">
          <i class="fas fa-times icon-margin"></i> ${isVi ? "Đóng trình theo dõi" : "Close Tracker"}
        </button>
      </div>

      <div style="margin-bottom: 20px; font-size: 0.88rem; color:var(--text-muted); line-height: 1.4;">
        ${isVi ? "Nhấp chuột vào từng nút tròn của quy trình để xem tài liệu, hình ảnh minh chứng và hóa đơn đỏ." : "Click on each process node to inspect verified reports, red-invoices and on-ground pictures."}
      </div>

      <!-- 5-Step Stepper -->
      <div class="tx-visual-flow" style="margin-bottom: 25px;">
        <div class="flow-node clickable ${isDonorActive ? 'active' : ''}" onclick="window.app.showTrackerStepDetails('${tx.txHash}', 'donor')">
          <div class="flow-node-icon"><i class="fas fa-wallet"></i></div>
          <div style="margin-top: 4px;">${isVi ? "1. Người gửi" : "1. Donor"}</div>
          <small class="flow-node-status" style="color:var(--success); font-weight:700;">${isVi ? "Đã gửi" : "Sent"}</small>
        </div>
        <div class="flow-node-line ${isContractActive ? 'active' : ''}"></div>
        
        <div class="flow-node clickable ${isContractActive ? 'active' : ''}" onclick="window.app.showTrackerStepDetails('${tx.txHash}', 'contract')">
          <div class="flow-node-icon"><i class="fas fa-file-signature"></i></div>
          <div style="margin-top: 4px;">${isVi ? "2. Hợp đồng" : "2. Smart Contract"}</div>
          <small class="flow-node-status" style="color:var(--success); font-weight:700;">${isVi ? "Đã ký" : "Signed"}</small>
        </div>
        <div class="flow-node-line ${isWalletActive ? 'active' : ''}"></div>
        
        <div class="flow-node clickable ${isWalletActive ? 'active' : ''}" onclick="window.app.showTrackerStepDetails('${tx.txHash}', 'wallet')">
          <div class="flow-node-icon"><i class="fas fa-university"></i></div>
          <div style="margin-top: 4px;">${isVi ? "3. Ví dự án" : "3. Campaign Wallet"}</div>
          <small class="flow-node-status">${isWalletActive ? (isVi ? "Đã nhận" : "Received") : (isVi ? "Đang chờ" : "Pending")}</small>
        </div>
        <div class="flow-node-line ${isReleasedActive ? 'active' : ''}"></div>
        
        <div class="flow-node clickable ${isReleasedActive ? 'active' : ''}" onclick="window.app.showTrackerStepDetails('${tx.txHash}', 'released')">
          <div class="flow-node-icon"><i class="fas fa-hand-holding-usd"></i></div>
          <div style="margin-top: 4px;">${isVi ? "4. Giải ngân" : "4. Fund Released"}</div>
          <small class="flow-node-status">${isReleasedActive ? (isVi ? "Hoàn tất" : "Released") : (isVi ? "Đang chờ" : "Pending")}</small>
        </div>
        <div class="flow-node-line ${isBeneficiaryActive ? 'active' : ''}"></div>
        
        <div class="flow-node clickable ${isBeneficiaryActive ? 'active' : ''}" onclick="window.app.showTrackerStepDetails('${tx.txHash}', 'beneficiary')">
          <div class="flow-node-icon"><i class="fas fa-home"></i></div>
          <div style="margin-top: 4px;">${isVi ? "5. Người nhận" : "5. Beneficiary"}</div>
          <small class="flow-node-status">${isBeneficiaryActive ? (isVi ? "Xác minh" : "Verified") : (isVi ? "Đang chờ" : "Pending")}</small>
        </div>
      </div>

      <!-- Dynamic Step Info area -->
      <div id="tracker-step-info-box" class="flow-step-details-card">
        <!-- Renders step details -->
      </div>
    `;

    let defaultStep = "donor";
    if (isBeneficiaryActive) defaultStep = "beneficiary";
    else if (isReleasedActive) defaultStep = "released";
    else if (isWalletActive) defaultStep = "wallet";
    
    this.showTrackerStepDetails(tx.txHash, defaultStep);
  }

  showTrackerStepDetails(hash, step) {
    const isVi = this.currentLang === "vi";
    const tx = window.transactions.find(t => t.txHash === hash);
    if (!tx) return;

    const container = document.getElementById("tracker-step-info-box");
    if (!container) return;

    const camp = window.campaigns.find(c => c.id === tx.campaignId);
    const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : tx.campaignId;
    const charity = camp ? (isVi ? camp.charityVi : camp.charityEn) : "Tổ chức từ thiện";
    const wallet = camp ? camp.walletAddress : tx.recipient;
    const location = camp ? (isVi ? (window.locationMap[camp.id]?.vi || "Việt Nam") : (window.locationMap[camp.id]?.en || "Vietnam")) : "Việt Nam";

    let html = "";
    if (step === "donor") {
      const donorLabel = tx.donor === "Anonymous" || tx.donor === "Khách vô danh" ? (isVi ? "Ẩn danh (Vô danh)" : "Anonymous Wallet") : tx.donor;
      html = `
        <h4 style="margin:0 0 10px 0; color:var(--primary); font-size:0.95rem;">
          <i class="fas fa-wallet icon-margin"></i> ${isVi ? "Bước 1: Nhà hảo tâm gửi tiền mã hóa" : "Step 1: Donor transfers cryptocurrency"}
        </h4>
        <div style="font-size:0.88rem; display:flex; flex-direction:column; gap:8px;">
          <div><strong>${isVi ? "Ví người gửi" : "Sender Wallet"}:</strong> <code>${donorLabel}</code></div>
          <div><strong>${isVi ? "Số tiền quyên góp" : "Donation Amount"}:</strong> ${tx.amountCrypto} ${tx.coin} <span style="color:var(--success); font-weight:700;">($${tx.amountUSD.toLocaleString()} USD)</span></div>
          <div><strong>${isVi ? "Thời gian gửi" : "Transaction Timestamp"}:</strong> ${new Date(tx.timestamp).toLocaleString()}</div>
          <div><strong>${isVi ? "Mã giao dịch Blockchain" : "TxHash Ledger Proof"}:</strong> <code style="word-break:break-all;">${tx.txHash}</code></div>
        </div>
      `;
    } else if (step === "contract") {
      html = `
        <h4 style="margin:0 0 10px 0; color:var(--primary); font-size:0.95rem;">
          <i class="fas fa-file-signature icon-margin"></i> ${isVi ? "Bước 2: Hợp đồng thông minh lưu trữ và định vị" : "Step 2: Smart Contract Routing & Audit"}
        </h4>
        <div style="font-size:0.88rem; display:flex; flex-direction:column; gap:8px;">
          <div><strong>${isVi ? "Địa chỉ Hợp đồng" : "Contract Address"}:</strong> <code>0x6e838778b7ef493389256247c4514b356e838778</code></div>
          <div><strong>${isVi ? "Tình trạng kiểm toán" : "Security Audit Status"}:</strong> <span style="color:var(--success); font-weight:700;"><i class="fas fa-shield-alt"></i> CertiK Verified (Score: 98/100)</span></div>
          <div><strong>${isVi ? "Dữ liệu Oracle giá" : "Oracle Price Feed"}:</strong> <span style="color:#0066cc; font-weight:700;"><i class="fas fa-link"></i> Chainlink Eth/Usd Mainnet feed</span></div>
          <div><strong>${isVi ? "Trạng thái dòng tiền" : "Funds Routing Status"}:</strong> ${isVi ? "Giao dịch đã được khóa tạm thời trên Blockchain chờ phân bổ về ví tổ chức." : "Funds securely held and registered for automated routing to the campaign wallet."}</div>
        </div>
      `;
    } else if (step === "wallet") {
      const isWalletActive = (tx.status === "allocated" || tx.status === "disbursed" || tx.status === "completed");
      html = `
        <h4 style="margin:0 0 10px 0; color:var(--primary); font-size:0.95rem;">
          <i class="fas fa-university icon-margin"></i> ${isVi ? "Bước 3: Nhận tiền tại ví Chiến dịch từ thiện" : "Step 3: Received at Campaign Wallet"}
        </h4>
        <div style="font-size:0.88rem; display:flex; flex-direction:column; gap:8px;">
          <div><strong>${isVi ? "Tổ chức tiếp nhận" : "Charity Entity"}:</strong> <strong>${charity}</strong></div>
          <div><strong>${isVi ? "Dự án thụ hưởng" : "Target Campaign"}:</strong> ${campTitle}</div>
          <div><strong>${isVi ? "Địa chỉ ví nhận" : "Campaign Wallet Address"}:</strong> <code>${wallet}</code></div>
          <div><strong>${isVi ? "Trạng thái tiếp nhận" : "Allocation Status"}:</strong> 
            ${isWalletActive 
              ? `<span style="color:var(--success); font-weight:700;"><i class="fas fa-check-circle"></i> ${isVi ? "Đã nhận tiền & quy đổi USD thành công" : "Received & Swapped to USD"}</span>`
              : `<span style="color:var(--text-muted);"><i class="fas fa-spinner fa-spin"></i> ${isVi ? "Đang chờ hợp đồng phân bổ" : "Awaiting allocation..."}</span>`
            }
          </div>
        </div>
      `;
    } else if (step === "released") {
      const active = (tx.status === "disbursed" || tx.status === "completed");
      if (active) {
        html = `
          <h4 style="margin:0 0 10px 0; color:var(--primary); font-size:0.95rem;">
            <i class="fas fa-hand-holding-usd icon-margin"></i> ${isVi ? "Bước 4: Giải ngân tài chính & Tải hóa đơn chứng từ" : "Step 4: Fund Released & Expenditure Reporting"}
          </h4>
          <div style="font-size:0.88rem; display:flex; flex-direction:column; gap:8px;">
            <div><strong>${isVi ? "Số tiền giải ngân" : "Disbursed Value"}:</strong> <span style="color:var(--success); font-weight:700;">$${(tx.disbursedAmountUSD || tx.amountUSD).toLocaleString()} USD</span></div>
            <div><strong>${isVi ? "Chi tiết mục tiêu giải ngân" : "Spending Description"}:</strong> ${isVi ? tx.disbursementDescriptionVi : tx.disbursementDescriptionEn}</div>
            <div>
              <strong>${isVi ? "Hóa đơn đỏ/Báo cáo tài chính" : "Disbursement Billing PDF"}:</strong>
              <a href="#" onclick="alert('${isVi ? "Đang tải báo cáo: " : "Downloading report: "}' + '${tx.disbursementReportUrl}'); return false;" class="proof-document-link" style="display:inline-flex;">
                <i class="fas fa-file-pdf"></i> ${isVi ? "Tải hóa đơn đỏ chứng từ.pdf" : "Download Disbursement Report.pdf"}
              </a>
            </div>
          </div>
        `;
      } else {
        html = `
          <h4 style="margin:0 0 10px 0; color:var(--text-muted); font-size:0.95rem;">
            <i class="fas fa-clock icon-margin"></i> ${isVi ? "Bước 4: Chờ Giải ngân chi tiêu" : "Step 4: Awaiting Fund Release"}
          </h4>
          <p style="font-size:0.88rem; margin:0; opacity:0.8;">
            ${isVi ? "Tổ chức từ thiện hiện chưa thực hiện giải ngân cho khoản đóng góp này. Khi tổ chức mua nhu yếu phẩm và gửi báo cáo hóa đơn đỏ, bước này sẽ tự động được kích hoạt." : "The charity organization has not released these funds yet. Once expenditure reports and billing documents are submitted, this node will activate."}
          </p>
        `;
      }
    } else if (step === "beneficiary") {
      const active = (tx.status === "completed");
      if (active) {
        html = `
          <h4 style="margin:0 0 10px 0; color:var(--primary); font-size:0.95rem;">
            <i class="fas fa-home icon-margin"></i> ${isVi ? "Bước 5: Người nhận xác thực đã nhận hàng/tiền hỗ trợ" : "Step 5: Beneficiary Proof & Delivery Verification"}
          </h4>
          <div style="font-size:0.88rem; display:flex; flex-direction:column; gap:8px;">
            <div><strong>${isVi ? "Địa điểm tiếp nhận" : "Beneficiary Location"}:</strong> ${location}</div>
            <div><strong>${isVi ? "Phản hồi/Ý kiến người nhận" : "Recipient Statement"}:</strong> <em>"${isVi ? tx.beneficiaryCommentsVi : tx.beneficiaryCommentsEn}"</em></div>
            <div><strong>${isVi ? "Thời gian xác nhận" : "Confirmation Time"}:</strong> ${new Date(tx.beneficiaryConfirmationTimestamp).toLocaleString()}</div>
            <div>
              <strong>${isVi ? "Hình ảnh minh chứng thực tế" : "Verified Photo Proof"}:</strong><br>
              <img src="${tx.beneficiaryProofPhoto}" class="proof-photo-thumbnail" alt="beneficiary proof">
            </div>
          </div>
        `;
      } else {
        html = `
          <h4 style="margin:0 0 10px 0; color:var(--text-muted); font-size:0.95rem;">
            <i class="fas fa-clock icon-margin"></i> ${isVi ? "Bước 5: Chờ người nhận xác thực" : "Step 5: Awaiting Beneficiary Verification"}
          </h4>
          <p style="font-size:0.88rem; margin:0; opacity:0.8;">
            ${isVi ? "Vui lòng chờ người thụ hưởng (người dân lũ lụt, nhà trường Điện Biên...) nhận vật phẩm hỗ trợ thực tế và tải ảnh minh chứng thực địa lên chuỗi khối." : "Awaiting the final beneficiaries to receive the resources on-ground and submit photograph validation to the ledger."}
          </p>
        `;
      }
    }

    container.innerHTML = html;
  }
}

// Instantiation global
window.app = new PlatformApp();
window.addEventListener("DOMContentLoaded", () => {
  window.app.init();
});
