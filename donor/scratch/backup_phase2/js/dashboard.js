// js/dashboard.js

class DashboardManager {
  constructor() {
    this.currentViewMode = "transparency"; // "transparency" | "donor" | "charity" | "beneficiary" | "admin"
    this.charts = {};
    
    // Initialize mock admin data in localStorage if missing
    if (!localStorage.getItem("donor_blocked_wallets")) {
      localStorage.setItem("donor_blocked_wallets", JSON.stringify([]));
    }
    if (!localStorage.getItem("donor_pending_orgs")) {
      localStorage.setItem("donor_pending_orgs", JSON.stringify([
        { id: "org-1", nameVi: "Bảo tồn Động vật Hoang dã Việt Nam", nameEn: "Vietnam Wildlife Rescue Union", contact: "contact@vietwildlife.org" },
        { id: "org-2", nameVi: "Bếp ăn Từ thiện Thành phố Hà Nội", nameEn: "Hanoi Charity Kitchen Initiative", contact: "hanoikitchen@charity.vn" },
        { id: "org-3", nameVi: "Hội Chữ Thập Đỏ Tỉnh Lào Cai", nameEn: "Lao Cai Province Red Cross", contact: "laocai@redcross.org.vn" }
      ]));
    }
  }

  init() {
    this.setupViewToggle();
    this.setupCampaignForm();
    this.setupDisbursementForm();
    this.setupBeneficiaryForm();
    this.renderDashboard();
    
    // Listen for events to redraw
    window.addEventListener("walletUpdated", () => this.renderDashboard());
    window.addEventListener("ledgerUpdated", () => this.renderDashboard());
  }

  setupViewToggle() {
    const tabs = document.querySelectorAll(".dashboard-role-tabs-bar .role-tab");
    tabs.forEach(tab => {
      tab.addEventListener("click", (e) => {
        const btn = e.currentTarget;
        const role = btn.getAttribute("data-role");
        this.currentViewMode = role;
        
        tabs.forEach(t => t.classList.remove("active"));
        btn.classList.add("active");
        
        this.renderDashboard();
      });
    });
  }

  setupCampaignForm() {
    const form = document.getElementById("campaign-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const isVi = window.currentLang === "vi";
      
      const titleVi = document.getElementById("new-camp-title-vi").value.trim();
      const titleEn = document.getElementById("new-camp-title-en").value.trim();
      const target = parseFloat(document.getElementById("new-camp-target").value) || 1000;
      const category = document.getElementById("new-camp-category").value;
      const wallet = document.getElementById("new-camp-wallet").value.trim();
      const descVi = document.getElementById("new-camp-desc-vi").value.trim();
      const descEn = document.getElementById("new-camp-desc-en").value.trim();

      if (!titleVi || !titleEn || !wallet) {
        alert("Vui lòng nhập đầy đủ thông tin bắt buộc / Please fill in all required fields.");
        return;
      }

      // Create new campaign
      const ext = (category === "environment" || category === "health") ? "png" : "jpg";
      const filename = category === "disaster" ? "disaster" : category === "environment" ? "reforestation" : category === "health" ? "clean_water" : "education";
      
      const newCamp = {
        id: `campaign-${Date.now()}`,
        category: category,
        titleVi: titleVi,
        titleEn: titleEn,
        charityVi: "Tổ chức Liên hợp Tình thương",
        charityEn: "United Charity Foundation",
        descriptionVi: descVi || titleVi,
        descriptionEn: descEn || titleEn,
        image: `images/${filename}.${ext}`, 
        targetUSD: target,
        raisedUSD: 0,
        walletAddress: wallet,
        impactVi: "Đang cập nhật...",
        impactEn: "Updating...",
        whyDonateVi: "Đóng góp trực tiếp hỗ trợ chi trả các gói vật phẩm thiết yếu tại địa bàn.",
        whyDonateEn: "Direct donation funding essential supply packages on ground.",
        orgInfoVi: "Giấy phép hoạt động: 789/GP-BNV. Kiểm toán độc lập bởi Deloitte. Hiệu quả sử dụng quỹ: 94.2%.",
        orgInfoEn: "NGO License: 789/GP-BNV. Audited by Deloitte. Fund Efficiency: 94.2%."
      };

      const savedCampaigns = JSON.parse(localStorage.getItem("donor_campaigns") || "null") || [...window.defaultCampaigns];
      savedCampaigns.push(newCamp);
      localStorage.setItem("donor_campaigns", JSON.stringify(savedCampaigns));
      window.campaigns = savedCampaigns;

      const modal = document.getElementById("campaign-modal");
      if (modal) modal.style.display = "none";
      form.reset();

      window.dispatchEvent(new CustomEvent("campaignsUpdated"));
      this.renderDashboard();
      
      if (typeof confetti === "function") {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }
    });
  }

  setupDisbursementForm() {
    const form = document.getElementById("disburse-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const isVi = window.currentLang === "vi";
      const hash = document.getElementById("disburse-tx-hash").value;
      const desc = document.getElementById("disburse-desc").value.trim();
      const report = document.getElementById("disburse-report").value;

      const tx = window.transactions.find(t => t.txHash === hash);
      if (tx) {
        tx.status = "disbursed";
        tx.disbursedAmountUSD = tx.amountUSD;
        tx.disbursementDescriptionVi = desc;
        tx.disbursementDescriptionEn = desc;
        tx.disbursementReportUrl = report;

        // Save to localStorage
        localStorage.setItem("donor_blockchain_txs", JSON.stringify(window.transactions));

        // Close modal
        document.getElementById("disburse-modal").style.display = "none";
        form.reset();

        alert(isVi ? "Giải ngân tài chính thành công! Đã cập nhật báo cáo hóa đơn." : "Disbursement successful! Spending report uploaded to ledger.");
        window.dispatchEvent(new CustomEvent("ledgerUpdated"));
        this.renderDashboard();
      }
    });
  }

  setupBeneficiaryForm() {
    const form = document.getElementById("beneficiary-proof-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const isVi = window.currentLang === "vi";
      const hash = document.getElementById("proof-tx-hash").value;
      const comments = document.getElementById("proof-comments").value.trim();
      const photo = document.getElementById("proof-photo").value;

      const tx = window.transactions.find(t => t.txHash === hash);
      if (tx) {
        tx.status = "completed";
        tx.beneficiaryConfirmationTimestamp = new Date().toISOString();
        tx.beneficiaryCommentsVi = comments;
        tx.beneficiaryCommentsEn = comments;
        tx.beneficiaryProofPhoto = photo;

        // Save to localStorage
        localStorage.setItem("donor_blockchain_txs", JSON.stringify(window.transactions));

        // Close modal
        document.getElementById("beneficiary-proof-modal").style.display = "none";
        form.reset();

        alert(isVi ? "Xác nhận thụ hưởng thành công! Chứng chỉ hình ảnh đã được ghi nhận." : "Receipt verified! Photo proof successfully stored on blockchain ledger.");
        window.dispatchEvent(new CustomEvent("ledgerUpdated"));
        this.renderDashboard();
      }
    });
  }

  renderDashboard() {
    const isVi = window.currentLang === "vi";
    const container = document.getElementById("dashboard-content-area");
    if (!container) return;

    if (this.currentViewMode === "transparency") {
      this.renderTransparencyDashboard(container, isVi);
    } else if (this.currentViewMode === "donor") {
      this.renderDonorDashboard(container, isVi);
    } else if (this.currentViewMode === "charity") {
      this.renderCharityDashboard(container, isVi);
    } else if (this.currentViewMode === "beneficiary") {
      this.renderBeneficiaryDashboard(container, isVi);
    } else if (this.currentViewMode === "admin") {
      this.renderAdminDashboard(container, isVi);
    }
  }

  renderTransparencyDashboard(container, isVi) {
    const txs = window.transactions || [];
    const campaignCount = (window.campaigns || []).length;
    
    // Calculate total donors (unique addresses)
    const uniqueDonors = new Set();
    let totalDonationsUSD = 0;
    txs.forEach(tx => {
      totalDonationsUSD += tx.amountUSD;
      if (tx.donor && tx.donor !== "Anonymous" && tx.donor !== "Khách vô danh") {
        uniqueDonors.add(tx.donor);
      }
    });
    // Add default mock donors
    const donorCount = uniqueDonors.size + 42; 

    // Aggregate statistics card layout
    container.innerHTML = `
      <div class="dashboard-grid">
        <div class="dash-panel full-width" style="margin-bottom: 5px;">
          <h2 style="font-size:1.3rem; color:var(--primary); margin-bottom: 4px;">
            <i class="fas fa-eye icon-margin"></i> ${isVi ? "Cổng Giám sát Công khai & Minh bạch" : "Public Transparency & Impact Ledger"}
          </h2>
          <p style="margin:0; font-size:0.88rem; color:var(--text-muted);">
            ${isVi ? "Theo dõi báo cáo tài chính trực quan và minh chứng thực tế được giải ngân tự động bởi Hợp đồng thông minh." : "Real-time auditing dashboard mapping crypto fundraising to on-ground humanitarian aid."}
          </p>
        </div>

        <!-- 4 Stats Cards -->
        <div class="dash-panel" style="grid-column: span 1;">
          <div class="dash-stat-block" style="text-align: center;">
            <div class="number" style="color: var(--primary);">$${totalDonationsUSD.toLocaleString("en-US", {maximumFractionDigits: 0})}</div>
            <div class="label" style="font-size:0.75rem; text-transform: uppercase; letter-spacing:0.5px;">${isVi ? "Tổng tiền quyên góp" : "Total Contributions"}</div>
          </div>
        </div>
        <div class="dash-panel" style="grid-column: span 1;">
          <div class="dash-stat-block" style="text-align: center;">
            <div class="number" style="color: var(--accent-gold);">${campaignCount}</div>
            <div class="label" style="font-size:0.75rem; text-transform: uppercase; letter-spacing:0.5px;">${isVi ? "Dự án đang chạy" : "Active Campaigns"}</div>
          </div>
        </div>
        <div class="dash-panel" style="grid-column: span 1;">
          <div class="dash-stat-block" style="text-align: center;">
            <div class="number" style="color: var(--text-dark);">${donorCount}</div>
            <div class="label" style="font-size:0.75rem; text-transform: uppercase; letter-spacing:0.5px;">${isVi ? "Nhà hảo tâm (Ví)" : "Unique Donors"}</div>
          </div>
        </div>
        <div class="dash-panel" style="grid-column: span 1;">
          <div class="dash-stat-block" style="text-align: center;">
            <div class="number" style="color: var(--success);">${txs.length}</div>
            <div class="label" style="font-size:0.75rem; text-transform: uppercase; letter-spacing:0.5px;">${isVi ? "Giao dịch blockchain" : "Blockchain Transactions"}</div>
          </div>
        </div>

        <!-- Charts Panel -->
        <div class="dash-panel" style="grid-column: span 2;">
          <h3 class="dash-panel-title"><i class="fas fa-chart-bar"></i> ${isVi ? "Doanh thu quyên góp theo tháng (USD)" : "Monthly Donation Stream (USD)"}</h3>
          <div class="chart-container" style="position: relative; height: 250px; width: 100%;">
            <canvas id="chart-transparency-monthly"></canvas>
          </div>
        </div>

        <div class="dash-panel" style="grid-column: span 2;">
          <h3 class="dash-panel-title"><i class="fas fa-chart-pie"></i> ${isVi ? "Phân bổ dòng tiền theo chiến dịch" : "Contributions by Charity Campaign"}</h3>
          <div class="chart-container" style="position: relative; height: 250px; width: 100%;">
            <canvas id="chart-transparency-campaigns"></canvas>
          </div>
        </div>

        <!-- Verified Disbursements Table -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-shield-alt"></i> ${isVi ? "Nhật ký Giải ngân & Chứng từ thực tế" : "Verified Disbursement & Photo Proof Log"}</h3>
          <div class="table-container" style="margin-top: 10px; border: none;">
            <table class="explorer-table" style="width: 100%; border-collapse: collapse;">
              <thead>
                <tr style="border-bottom: 2px solid var(--border-color); text-align: left;">
                  <th>${isVi ? "Mã TxHash" : "TxHash"}</th>
                  <th>${isVi ? "Chiến dịch" : "Campaign"}</th>
                  <th>${isVi ? "Số tiền giải ngân" : "Disbursed Value"}</th>
                  <th>${isVi ? "Chi tiêu thực tế" : "Disbursement Details"}</th>
                  <th>${isVi ? "Bằng chứng/Ảnh thực tế" : "Audit Proof / Photos"}</th>
                </tr>
              </thead>
              <tbody>
                ${this.getDisbursementTableRows(txs, isVi)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Render Transparency Charts
    this.renderTransparencyCharts(txs, isVi);
  }

  getDisbursementTableRows(txs, isVi) {
    const disbursedTxs = txs.filter(tx => tx.status === "disbursed" || tx.status === "completed");
    if (disbursedTxs.length === 0) {
      return `<tr><td colspan="5" class="empty-state-table">${isVi ? "Chưa có đợt giải ngân nào." : "No disbursements recorded yet."}</td></tr>`;
    }

    return disbursedTxs.map(tx => {
      const camp = window.campaigns.find(c => c.id === tx.campaignId);
      const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : "Dự án khác";
      
      let proofHTML = "";
      if (tx.status === "completed" && tx.beneficiaryProofPhoto) {
        proofHTML = `
          <div style="display:flex; flex-direction:column; gap: 4px;">
            <span style="color:var(--success); font-weight:600; font-size:0.8rem;"><i class="fas fa-check-circle"></i> ${isVi ? "Người nhận xác nhận" : "Recipient Confirmed"}</span>
            <a href="${tx.beneficiaryProofPhoto}" target="_blank" class="proof-document-link" style="margin-top: 2px;">
              <i class="fas fa-image"></i> ${isVi ? "Xem ảnh thực tế" : "View Photo Proof"}
            </a>
          </div>
        `;
      } else {
        proofHTML = `<span style="color:var(--text-muted); font-size:0.85rem;"><i class="fas fa-clock"></i> ${isVi ? "Chờ người nhận xác thực" : "Awaiting beneficiary sign"}</span>`;
      }

      const reportLink = tx.disbursementReportUrl 
        ? `<a href="#" onclick="alert('${isVi ? "Đang tải báo cáo: " : "Downloading: "}' + '${tx.disbursementReportUrl}'); return false;" class="proof-document-link" style="margin-top: 5px;">
             <i class="fas fa-file-pdf"></i> ${isVi ? "Hóa đơn đỏ.pdf" : "Receipt_Bill.pdf"}
           </a>`
        : "";

      return `
        <tr style="border-bottom: 1px solid var(--border-color);">
          <td><code class="tx-hash-link" onclick="app.showTxDetails('${tx.txHash}')">${tx.txHash.slice(0, 10)}...</code></td>
          <td><strong>${campTitle}</strong></td>
          <td style="color: var(--success); font-weight:700;">$${(tx.disbursedAmountUSD || tx.amountUSD).toLocaleString()} USD</td>
          <td>
            <div style="font-size:0.85rem; max-width:280px; line-height: 1.3;">
              ${isVi ? (tx.disbursementDescriptionVi || "Chi tiêu thực tế") : (tx.disbursementDescriptionEn || "Disbursement report")}
            </div>
            ${reportLink}
          </td>
          <td>${proofHTML}</td>
        </tr>
      `;
    }).join("");
  }

  renderTransparencyCharts(txs, isVi) {
    // 1. Monthly revenue
    const monthLabels = isVi 
      ? ["Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8"]
      : ["May", "Jun", "Jul", "Aug"];
      
    // Calculate sums based on dates
    const mData = [0, 0, 0, 0]; // May, Jun, Jul, Aug
    txs.forEach(tx => {
      const date = new Date(tx.timestamp);
      const m = date.getMonth(); // 4=May, 5=Jun, 6=Jul, 7=Aug
      if (m === 4) mData[0] += tx.amountUSD;
      if (m === 5) mData[1] += tx.amountUSD;
      if (m === 6) mData[2] += tx.amountUSD;
      if (m === 7) mData[3] += tx.amountUSD;
    });

    const monthlyCtx = document.getElementById("chart-transparency-monthly");
    if (monthlyCtx) {
      if (this.charts.monthly) this.charts.monthly.destroy();
      this.charts.monthly = new Chart(monthlyCtx, {
        type: "bar",
        data: {
          labels: monthLabels,
          datasets: [{
            label: isVi ? "Số tiền nhận (USD)" : "Received Fund (USD)",
            data: mData,
            backgroundColor: "rgba(17, 63, 61, 0.8)",
            borderColor: "#113f3d",
            borderWidth: 1.5,
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } }
        }
      });
    }

    // 2. Campaigns distribution
    const campaignSums = {};
    txs.forEach(tx => {
      const camp = window.campaigns.find(c => c.id === tx.campaignId);
      const name = camp ? (isVi ? camp.titleVi : camp.titleEn) : tx.campaignId;
      campaignSums[name] = (campaignSums[name] || 0) + tx.amountUSD;
    });

    const campaignLabels = Object.keys(campaignSums);
    const campaignData = Object.values(campaignSums);

    const campaignCtx = document.getElementById("chart-transparency-campaigns");
    if (campaignCtx) {
      if (this.charts.campaigns) this.charts.campaigns.destroy();
      this.charts.campaigns = new Chart(campaignCtx, {
        type: "doughnut",
        data: {
          labels: campaignLabels.map(l => l.length > 25 ? l.slice(0, 25) + "..." : l),
          datasets: [{
            data: campaignData,
            backgroundColor: ["#113f3d", "#c5a880", "#2775ca", "#26a17b", "#7c3aed", "#e11d48", "#ea580c"],
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "right",
              labels: { boxWidth: 12, font: { size: 10 } }
            }
          }
        }
      });
    }
  }

  renderDonorDashboard(container, isVi) {
    const txs = window.transactions || [];
    const walletAddress = window.wallet.address;
    
    // Filter donor transactions
    const myTxs = window.wallet.isConnected 
      ? txs.filter(tx => tx.donor.toLowerCase() === walletAddress.toLowerCase() || tx.donor === "Anonymous" || tx.donor === "Khách vô danh")
      : txs;

    const totalUSD = myTxs.reduce((sum, tx) => sum + tx.amountUSD, 0);
    const totalTransactions = myTxs.length;

    // Calculate metrics
    const meals = Math.round(totalUSD * 0.2);
    const trees = Math.round(totalUSD * 0.05);
    const water = Math.round(totalUSD * 5);
    const scholarships = Math.round(totalUSD * 0.002 * 10) / 10; 

    // Achievements
    const badges = [];
    if (totalTransactions > 0) {
      badges.push({ id: "b1", nameVi: "Giao dịch đầu tiên", nameEn: "First Transaction", icon: "fa-rocket", color: "#0066cc" });
    }
    if (totalUSD >= 5000) {
      badges.push({ id: "b2", nameVi: "Nhà tài trợ Vàng", nameEn: "Gold Philanthropist", icon: "fa-crown", color: "#d97706" });
    } else if (totalUSD >= 1000) {
      badges.push({ id: "b3", nameVi: "Nhà tài trợ Bạc", nameEn: "Silver Philanthropist", icon: "fa-award", color: "#475569" });
    }
    if (myTxs.some(tx => {
      const camp = window.campaigns.find(c => c.id === tx.campaignId);
      return camp && camp.category === "environment";
    })) {
      badges.push({ id: "b4", nameVi: "Vệ binh Xanh", nameEn: "Eco Guardian", icon: "fa-leaf", color: "#10b981" });
    }

    let badgeHTML = badges.map(b => `
      <div class="badge-card" style="border: 1px solid ${b.color}25; padding: 12px; text-align: center; border-radius: 8px; background: white;">
        <i class="fas ${b.icon}" style="color: ${b.color}; font-size: 1.8rem; margin-bottom: 8px;"></i>
        <div style="font-weight:700; font-size:0.8rem;">${isVi ? b.nameVi : b.nameEn}</div>
      </div>
    `).join("");

    if (badges.length === 0) {
      badgeHTML = `<p class="empty-state" style="grid-column: span 3; text-align:center; color:var(--text-muted);">${isVi ? "Chưa có danh hiệu. Hãy thực hiện quyên góp!" : "No achievements yet. Make your first donation!"}</p>`;
    }

    let tableRows = myTxs.map(tx => {
      const camp = window.campaigns.find(c => c.id === tx.campaignId);
      const campTitle = camp ? (isVi ? camp.titleVi : camp.titleEn) : tx.campaignId;
      
      let statusLabel = tx.status;
      if (tx.status === "confirmed") statusLabel = isVi ? "Đã xác nhận" : "Confirmed";
      if (tx.status === "allocated") statusLabel = isVi ? "Đã phân bổ" : "Capital Allocated";
      if (tx.status === "disbursed") statusLabel = isVi ? "Đã giải ngân" : "Fund Released";
      if (tx.status === "completed") statusLabel = isVi ? "Minh chứng hoàn tất" : "Completed";

      return `
        <tr style="border-bottom: 1px solid var(--border-color);">
          <td><code class="tx-hash-link" onclick="app.showTxDetails('${tx.txHash}')">${tx.txHash.slice(0, 10)}...</code></td>
          <td><strong>${campTitle}</strong></td>
          <td>${tx.amountCrypto} ${tx.coin}</td>
          <td style="color: var(--success); font-weight:600;">$${tx.amountUSD.toLocaleString()} USD</td>
          <td><span class="status-badge ${tx.status}">${statusLabel}</span></td>
        </tr>
      `;
    }).join("");

    if (myTxs.length === 0) {
      tableRows = `<tr><td colspan="5" class="empty-state-table">${isVi ? "Bạn chưa thực hiện giao dịch nào." : "You have not made any donations yet."}</td></tr>`;
    }

    container.innerHTML = `
      <div class="dashboard-grid">
        <!-- Stats Panel -->
        <div class="dash-panel" style="grid-column: span 2;">
          <h3 class="dash-panel-title"><i class="fas fa-chart-line"></i> ${isVi ? "Thống kê đóng góp của bạn" : "Your Contribution Summary"}</h3>
          <div class="dash-stats-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 15px;">
            <div class="dash-stat-block" style="background: var(--bg-ivory); padding: 15px; border-radius: 8px; text-align: center;">
              <div class="number" style="font-size: 1.8rem; color: var(--primary);">$${totalUSD.toLocaleString()}</div>
              <div class="label" style="font-size: 0.8rem; color: var(--text-muted);">${isVi ? "Tổng số tiền đã tặng" : "Total Invested"}</div>
            </div>
            <div class="dash-stat-block" style="background: var(--bg-ivory); padding: 15px; border-radius: 8px; text-align: center;">
              <div class="number" style="font-size: 1.8rem; color: var(--accent-gold);">${totalTransactions}</div>
              <div class="label" style="font-size: 0.8rem; color: var(--text-muted);">${isVi ? "Số lần quyên góp" : "Donation Count"}</div>
            </div>
          </div>
        </div>

        <!-- Badges Panel -->
        <div class="dash-panel" style="grid-column: span 2;">
          <h3 class="dash-panel-title"><i class="fas fa-trophy"></i> ${isVi ? "Danh hiệu đạt được" : "Impact Badges"}</h3>
          <div class="badges-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 15px;">
            ${badgeHTML}
          </div>
        </div>

        <!-- Impact Meter -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-heartbeat"></i> ${isVi ? "Tác động thực tế quy đổi" : "Tangible Impact Equivalent"}</h3>
          <div class="impact-cards-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-top: 15px;">
            <div class="impact-card" style="text-align: center; padding: 15px; background: white; border: 1px solid var(--border-color); border-radius: 8px;">
              <i class="fas fa-utensils" style="color: #d97706; font-size: 2rem; margin-bottom: 8px;"></i>
              <div style="font-size: 1.6rem; font-weight:700;">${meals}</div>
              <div style="font-size:0.8rem; color:var(--text-muted);">${isVi ? "bữa ăn khẩn cấp" : "meals provided"}</div>
            </div>
            <div class="impact-card" style="text-align: center; padding: 15px; background: white; border: 1px solid var(--border-color); border-radius: 8px;">
              <i class="fas fa-tree" style="color: #10b981; font-size: 2rem; margin-bottom: 8px;"></i>
              <div style="font-size: 1.6rem; font-weight:700;">${trees}</div>
              <div style="font-size:0.8rem; color:var(--text-muted);">${isVi ? "cây xanh được trồng" : "trees planted"}</div>
            </div>
            <div class="impact-card" style="text-align: center; padding: 15px; background: white; border: 1px solid var(--border-color); border-radius: 8px;">
              <i class="fas fa-tint" style="color: #0066cc; font-size: 2rem; margin-bottom: 8px;"></i>
              <div style="font-size: 1.6rem; font-weight:700;">${water.toLocaleString()}</div>
              <div style="font-size:0.8rem; color:var(--text-muted);">${isVi ? "lít nước sạch" : "liters of clean water"}</div>
            </div>
            <div class="impact-card" style="text-align: center; padding: 15px; background: white; border: 1px solid var(--border-color); border-radius: 8px;">
              <i class="fas fa-graduation-cap" style="color: #7c3aed; font-size: 2rem; margin-bottom: 8px;"></i>
              <div style="font-size: 1.6rem; font-weight:700;">${scholarships}</div>
              <div style="font-size:0.8rem; color:var(--text-muted);">${isVi ? "suất học bổng" : "scholarships funded"}</div>
            </div>
          </div>
        </div>

        <!-- History -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-history"></i> ${isVi ? "Lịch sử giao dịch đóng góp" : "Your Contribution History"}</h3>
          <div class="table-container" style="margin-top: 15px; border:none;">
            <table class="explorer-table" style="width: 100%;">
              <thead>
                <tr style="border-bottom: 2px solid var(--border-color); text-align: left;">
                  <th>TxHash</th>
                  <th>${isVi ? "Chiến dịch nhận" : "Campaign"}</th>
                  <th>${isVi ? "Loại Crypto" : "Crypto"}</th>
                  <th>${isVi ? "Giá trị (USD)" : "USD Equivalent"}</th>
                  <th>${isVi ? "Trạng thái" : "Status"}</th>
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

  renderCharityDashboard(container, isVi) {
    const txs = window.transactions || [];
    const camps = window.campaigns || [];
    const myCampsCount = camps.length;
    
    // Total raised
    const totalRaised = txs.reduce((sum, tx) => sum + tx.amountUSD, 0);

    // List of campaigns
    const campaignRows = camps.map(camp => {
      const percent = Math.min(100, Math.round((camp.raisedUSD / camp.targetUSD) * 100));
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid var(--border-color); padding: 12px 0;">
          <div style="max-width: 60%;">
            <div style="font-weight: 700;">${isVi ? camp.titleVi : camp.titleEn}</div>
            <small style="color:var(--text-muted);">${isVi ? "Địa chỉ nhận: " : "Wallet: "}<code>${camp.walletAddress.slice(0, 12)}...</code></small>
          </div>
          <div style="text-align: right; width: 35%;">
            <div style="font-weight: 700; color: var(--primary);">$${camp.raisedUSD.toLocaleString()} / $${camp.targetUSD.toLocaleString()}</div>
            <div class="charity-progress-bar" style="height: 6px; margin-top: 4px; width: 100%;">
              <div class="charity-progress-fill" style="width: ${percent}%;"></div>
            </div>
          </div>
        </div>
      `;
    }).join("");

    // Disbursements management (Transactions at status allocated)
    const allocatedTxs = txs.filter(tx => tx.status === "allocated");
    let disbursementActionHTML = "";
    if (allocatedTxs.length === 0) {
      disbursementActionHTML = `<p class="empty-state" style="text-align:center; padding: 20px; color:var(--text-muted);">${isVi ? "Không có ngân sách nào đang chờ giải ngân." : "No pending donations waiting for disbursement."}</p>`;
    } else {
      disbursementActionHTML = allocatedTxs.map(tx => {
        const camp = camps.find(c => c.id === tx.campaignId);
        const title = camp ? (isVi ? camp.titleVi : camp.titleEn) : tx.campaignId;
        return `
          <div class="admin-org-card" style="border: 1px solid var(--border-color); border-radius: 8px; padding: 15px; margin-bottom: 10px; display:flex; justify-content:space-between; align-items:center; background:white;">
            <div>
              <div style="font-weight: 700; color: var(--primary);">${title}</div>
              <small style="color:var(--text-muted); display:block; margin-top: 3px;">Mã TxHash: <code>${tx.txHash.slice(0, 20)}...</code></small>
              <span style="font-weight:700; color:var(--success); display:block; margin-top: 5px;">Số tiền: $${tx.amountUSD.toLocaleString()} USD</span>
            </div>
            <button class="primary-btn" onclick="window.dashboard.openDisburseModal('${tx.txHash}', ${tx.amountUSD})" style="padding: 8px 15px; font-size: 0.8rem;">
              <i class="fas fa-coins icon-margin"></i> ${isVi ? "Giải ngân chi tiêu" : "Release Funds"}
            </button>
          </div>
        `;
      }).join("");
    }

    container.innerHTML = `
      <div class="dashboard-grid">
        <div class="dash-panel full-width" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:15px; margin-bottom: 5px;">
          <div>
            <h2 style="font-size:1.3rem; color:var(--primary); margin:0 0 4px 0;"><i class="fas fa-building icon-margin"></i> ${isVi ? "Cổng thông tin Tổ chức Từ thiện" : "Charity Organization Panel"}</h2>
            <p style="margin:0; font-size:0.88rem; color:var(--text-muted);">${isVi ? "Đăng tải chiến dịch mới và giải ngân ngân quỹ kèm báo cáo tài chính." : "Launch new donation programs, submit expenditure billing reports."}</p>
          </div>
          <button class="primary-btn" onclick="document.getElementById('campaign-modal').style.display='flex'">
            <i class="fas fa-plus icon-margin"></i> ${isVi ? "Tạo chiến dịch mới" : "Launch Campaign"}
          </button>
        </div>

        <!-- Stats -->
        <div class="dash-panel" style="grid-column: span 2;">
          <div class="dash-stats-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 15px;">
            <div style="background:var(--bg-ivory); padding: 15px; border-radius: 8px; text-align: center;">
              <div class="number" style="font-size: 1.8rem; color: var(--primary);">$${totalRaised.toLocaleString()}</div>
              <div class="label" style="font-size: 0.8rem; color: var(--text-muted);">${isVi ? "Tổng số tiền đã nhận" : "Total Funds Raised"}</div>
            </div>
            <div style="background:var(--bg-ivory); padding: 15px; border-radius: 8px; text-align: center;">
              <div class="number" style="font-size: 1.8rem; color: var(--accent-gold);">${myCampsCount}</div>
              <div class="label" style="font-size: 0.8rem; color: var(--text-muted);">${isVi ? "Dự án đang quản lý" : "My Campaigns"}</div>
            </div>
          </div>
        </div>

        <!-- Coin Distribution Chart -->
        <div class="dash-panel" style="grid-column: span 2;">
          <h3 class="dash-panel-title"><i class="fas fa-coins"></i> ${isVi ? "Cơ cấu các đồng tiền đóng góp" : "Donation Coin Breakdown"}</h3>
          <div class="chart-container" style="position: relative; height: 180px; margin-top: 15px;">
            <canvas id="chart-charity-coins"></canvas>
          </div>
        </div>

        <!-- Active campaigns list -->
        <div class="dash-panel" style="grid-column: span 2;">
          <h3 class="dash-panel-title"><i class="fas fa-tasks"></i> ${isVi ? "Danh sách chiến dịch của tôi" : "My Active Campaigns"}</h3>
          <div style="margin-top: 15px; display:flex; flex-direction:column; gap:5px;">
            ${campaignRows}
          </div>
        </div>

        <!-- Disbursable Funds panel -->
        <div class="dash-panel" style="grid-column: span 2;">
          <h3 class="dash-panel-title"><i class="fas fa-hand-holding-usd"></i> ${isVi ? "Giải ngân quỹ & Gửi báo cáo" : "Disbursement Audit & Reporting"}</h3>
          <div style="margin-top: 15px;">
            ${disbursementActionHTML}
          </div>
        </div>
      </div>
    `;

    // Render local charts
    this.renderCharityCharts(txs);
  }

  openDisburseModal(hash, amount) {
    const modal = document.getElementById("disburse-modal");
    if (!modal) return;

    document.getElementById("disburse-tx-hash").value = hash;
    document.getElementById("disburse-tx-hash-display").innerText = hash;
    document.getElementById("disburse-amount-display").innerText = `$${amount.toLocaleString()} USD`;

    modal.style.display = "flex";
  }

  renderCharityCharts(txs) {
    const coinData = { BTC: 0, ETH: 0, SOL: 0, USDC: 0, USDT: 0 };
    txs.forEach(tx => {
      if (coinData[tx.coin] !== undefined) {
        coinData[tx.coin] += tx.amountUSD;
      }
    });

    const coinCtx = document.getElementById("chart-charity-coins");
    if (coinCtx) {
      if (this.charts.charityCoins) this.charts.charityCoins.destroy();
      this.charts.charityCoins = new Chart(coinCtx, {
        type: "doughnut",
        data: {
          labels: Object.keys(coinData),
          datasets: [{
            data: Object.values(coinData),
            backgroundColor: ["#f5a623", "#627eea", "#a03cff", "#2775ca", "#26a17b"],
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "right", labels: { boxWidth: 10, font: { size: 10 } } } }
        }
      });
    }
  }

  renderBeneficiaryDashboard(container, isVi) {
    const txs = window.transactions || [];
    const camps = window.campaigns || [];
    
    // Filter transactions disbursed but not completed (waiting for beneficiary sign)
    const disbursedTxs = txs.filter(tx => tx.status === "disbursed");
    
    let rowsHTML = "";
    if (disbursedTxs.length === 0) {
      rowsHTML = `<p class="empty-state" style="text-align:center; padding: 30px; color:var(--text-muted);">${isVi ? "Chưa có khoản hỗ trợ giải ngân nào đang chờ duyệt." : "No pending disbursements waiting for confirmation."}</p>`;
    } else {
      rowsHTML = disbursedTxs.map(tx => {
        const camp = camps.find(c => c.id === tx.campaignId);
        const title = camp ? (isVi ? camp.titleVi : camp.titleEn) : tx.campaignId;
        const org = camp ? (isVi ? camp.charityVi : camp.charityEn) : "Tổ chức từ thiện";
        const location = camp ? (isVi ? (window.locationMap[camp.id]?.vi || "Việt Nam") : (window.locationMap[camp.id]?.en || "Vietnam")) : "Việt Nam";

        return `
          <div class="admin-org-card" style="border: 1px solid var(--border-color); border-radius: 8px; padding: 20px; margin-bottom: 12px; background: white;">
            <div style="flex-grow: 1; margin-right: 15px;">
              <h4 style="margin: 0 0 5px 0; color: var(--primary); font-size: 1.1rem;">${title}</h4>
              <div style="font-size:0.85rem; color:var(--text-muted); margin-bottom: 8px;">
                <i class="fas fa-building icon-margin"></i> ${org} | <i class="fas fa-map-marker-alt icon-margin"></i> ${location}
              </div>
              <div style="font-size:0.9rem; padding: 10px; background: var(--bg-ivory); border-radius: 6px; margin-bottom: 10px; border-left: 3px solid var(--accent-gold);">
                <strong>${isVi ? "Nội dung cứu trợ:" : "Charity Spending Note:"}</strong> 
                ${isVi ? tx.disbursementDescriptionVi : tx.disbursementDescriptionEn}
              </div>
              <small style="color:var(--text-muted);">Mã TxHash giải ngân: <code>${tx.txHash}</code></small>
            </div>
            <div style="text-align: right; min-width: 140px; display:flex; flex-direction:column; justify-content:center; align-items:flex-end; gap:8px;">
              <div style="font-size: 1.3rem; font-weight:700; color:var(--success);">$${tx.amountUSD.toLocaleString()} USD</div>
              <button class="primary-btn" onclick="window.dashboard.openProofModal('${tx.txHash}', ${tx.amountUSD})" style="padding: 8px 15px; font-size:0.8rem;">
                <i class="fas fa-hand-holding-heart icon-margin"></i> ${isVi ? "Nhận hỗ trợ & Đăng ảnh" : "Confirm & Proof"}
              </button>
            </div>
          </div>
        `;
      }).join("");
    }

    container.innerHTML = `
      <div class="dashboard-grid">
        <div class="dash-panel full-width" style="margin-bottom: 5px;">
          <h2 style="font-size:1.3rem; color:var(--primary); margin:0 0 4px 0;"><i class="fas fa-hand-holding-heart icon-margin"></i> ${isVi ? "Cổng thông tin Thụ hưởng Hỗ trợ" : "Beneficiary Operations Portal"}</h2>
          <p style="margin:0; font-size:0.88rem; color:var(--text-muted);">${isVi ? "Người thụ hưởng thực tế xem các đợt giải ngân tài trợ, xác nhận ký số và tải ảnh minh chứng thực địa." : "Beneficiary verification screen to sign receipt and publish actual proof photos back to ledger."}</p>
        </div>

        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-clock"></i> ${isVi ? "Danh sách khoản hỗ trợ đang chờ xác nhận" : "Pending Funding Disbursements"}</h3>
          <div style="margin-top: 15px;">
            ${rowsHTML}
          </div>
        </div>
      </div>
    `;
  }

  openProofModal(hash, amount) {
    const modal = document.getElementById("beneficiary-proof-modal");
    if (!modal) return;

    document.getElementById("proof-tx-hash").value = hash;
    document.getElementById("proof-tx-hash-display").innerText = hash;
    document.getElementById("proof-amount-display").innerText = `$${amount.toLocaleString()} USD`;

    modal.style.display = "flex";
  }

  renderAdminDashboard(container, isVi) {
    // 1. Pending organizations list
    const pendingOrgs = JSON.parse(localStorage.getItem("donor_pending_orgs") || "[]");
    let orgHTML = "";
    if (pendingOrgs.length === 0) {
      orgHTML = `<p class="empty-state" style="text-align:center; color:var(--text-muted);">${isVi ? "Không có tổ chức nào đang chờ phê duyệt." : "No pending charities waiting for review."}</p>`;
    } else {
      orgHTML = pendingOrgs.map(org => `
        <div class="admin-org-card" id="card-${org.id}" style="border: 1px solid var(--border-color); border-radius: 8px; padding: 15px; margin-bottom: 10px; display:flex; justify-content:space-between; align-items:center; background:white;">
          <div>
            <div style="font-weight: 700; color: var(--primary);">${isVi ? org.nameVi : org.nameEn}</div>
            <small style="color:var(--text-muted);">${org.contact} | ${isVi ? "Chứng thư nộp: Hợp lệ" : "Documentation: Valid"}</small>
          </div>
          <div class="admin-action-group">
            <button class="primary-btn" onclick="window.dashboard.approveOrg('${org.id}', true)" style="padding: 6px 12px; font-size: 0.78rem; background-color: var(--success); border-color:var(--success);">
              <i class="fas fa-check icon-margin"></i> ${isVi ? "Phê duyệt" : "Approve"}
            </button>
            <button class="secondary-btn" onclick="window.dashboard.approveOrg('${org.id}', false)" style="padding: 6px 12px; font-size: 0.78rem; border-color: #ef4444; color: #ef4444;">
              <i class="fas fa-times icon-margin"></i> ${isVi ? "Từ chối" : "Reject"}
            </button>
          </div>
        </div>
      `).join("");
    }

    // 2. Block/Unblock users list
    const wallets = [
      { address: "0x98A94CbD629dF3B77aDbCc8a64DE57A9188eCdA5", role: isVi ? "Nhà hảo tâm (Vàng)" : "Donor (Gold)" },
      { address: "0x8A123049FdBcc83D5aDe9808d4C27e90956CdA89", role: isVi ? "Nhà hảo tâm (Bạc)" : "Donor (Silver)" },
      { address: "0x789bCa6291C22905B2096C6b744093847e09d57a", role: isVi ? "Nhà hảo tâm" : "Donor" },
      { address: "0x71C22905B2096C6b7440938479e09d57a918a9B8", role: isVi ? "Ví Tổ chức Yagi" : "Yagi Charity Wallet" }
    ];
    const blockedWallets = JSON.parse(localStorage.getItem("donor_blocked_wallets") || "[]");
    const walletRows = wallets.map(w => {
      const isBlocked = blockedWallets.includes(w.address.toLowerCase());
      return `
        <tr>
          <td><code style="font-family:monospace; font-size:0.85rem;">${w.address}</code></td>
          <td>${w.role}</td>
          <td>
            <span style="font-weight:700; color: ${isBlocked ? 'red' : 'green'};">
              ${isBlocked ? (isVi ? "Bị khóa" : "Suspended") : (isVi ? "Hoạt động" : "Active")}
            </span>
          </td>
          <td>
            <button class="secondary-btn" onclick="window.dashboard.toggleWalletBlock('${w.address}')" style="padding: 4px 10px; font-size: 0.75rem; border-color:${isBlocked ? 'green' : 'red'}; color:${isBlocked ? 'green' : 'red'};">
              ${isBlocked ? (isVi ? "Mở khóa" : "Activate") : (isVi ? "Khóa ví" : "Suspend")}
            </button>
          </td>
        </tr>
      `;
    }).join("");

    // 3. Pause/delete campaigns list
    const camps = window.campaigns || [];
    const campaignRows = camps.map(camp => {
      const isPaused = camp.paused === true;
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid var(--border-color); padding: 10px 0;">
          <div style="max-width: 60%;">
            <div style="font-weight: 700;">${isVi ? camp.titleVi : camp.titleEn}</div>
            <small style="color:var(--text-muted);">${isVi ? "Tổ chức: " : "Org: "}${isVi ? camp.charityVi : camp.charityEn}</small>
          </div>
          <div class="admin-action-group">
            <button class="secondary-btn" onclick="window.dashboard.toggleCampaignPause('${camp.id}')" style="padding: 5px 10px; font-size: 0.75rem;">
              <i class="fas ${isPaused ? 'fa-play' : 'fa-pause'} icon-margin"></i> 
              ${isPaused ? (isVi ? "Kích hoạt" : "Resume") : (isVi ? "Tạm dừng" : "Pause")}
            </button>
            <button class="secondary-btn" onclick="window.dashboard.deleteCampaign('${camp.id}')" style="padding: 5px 10px; font-size: 0.75rem; border-color: #ef4444; color: #ef4444;">
              <i class="fas fa-trash icon-margin"></i> ${isVi ? "Xóa" : "Delete"}
            </button>
          </div>
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <div class="dashboard-grid">
        <div class="dash-panel full-width" style="margin-bottom: 5px;">
          <h2 style="font-size:1.3rem; color:var(--primary); margin:0 0 4px 0;"><i class="fas fa-user-shield icon-margin"></i> ${isVi ? "Cổng quản trị tối cao của Admin" : "Platform Administration & DAO Governance"}</h2>
          <p style="margin:0; font-size:0.88rem; color:var(--text-muted);">${isVi ? "Duyệt đơn vị từ thiện mới, kiểm soát ví giao dịch, quản trị tình trạng hoạt động các chiến dịch." : " DAO portal to approve entities, pause malicious smart contracts, suspend malicious wallets."}</p>
        </div>

        <!-- Org Approve -->
        <div class="dash-panel" style="grid-column: span 2;">
          <h3 class="dash-panel-title"><i class="fas fa-clipboard-check"></i> ${isVi ? "Phê duyệt Đơn đăng ký Tổ chức từ thiện" : "Charity Registration Approvals"}</h3>
          <div style="margin-top: 15px;">
            ${orgHTML}
          </div>
        </div>

        <!-- Pause campaigns -->
        <div class="dash-panel" style="grid-column: span 2;">
          <h3 class="dash-panel-title"><i class="fas fa-exclamation-triangle"></i> ${isVi ? "Kiểm soát Trạng thái Chiến dịch" : "Campaign Pause/Delete Control"}</h3>
          <div style="margin-top: 15px; display:flex; flex-direction:column; gap:5px;">
            ${campaignRows}
          </div>
        </div>

        <!-- Manage wallets -->
        <div class="dash-panel full-width">
          <h3 class="dash-panel-title"><i class="fas fa-users-cog"></i> ${isVi ? "Quản lý Địa chỉ ví Người dùng" : "Suspicious User Wallet Auditing"}</h3>
          <table class="admin-wallet-table">
            <thead>
              <tr style="text-align: left; border-bottom: 2px solid var(--border-color);">
                <th>${isVi ? "Địa chỉ Ví" : "Wallet Address"}</th>
                <th>${isVi ? "Vai trò" : "Role"}</th>
                <th>${isVi ? "Trạng thái" : "Status"}</th>
                <th>${isVi ? "Hành động" : "Actions"}</th>
              </tr>
            </thead>
            <tbody>
              ${walletRows}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  approveOrg(id, accept) {
    const isVi = window.currentLang === "vi";
    const pendingOrgs = JSON.parse(localStorage.getItem("donor_pending_orgs") || "[]");
    const org = pendingOrgs.find(o => o.id === id);
    if (!org) return;

    if (accept) {
      alert(isVi ? `Đã phê duyệt tổ chức: ${org.nameVi}` : `Approved charity: ${org.nameEn}`);
      // In real life, we would add to a list. Here we just remove from pending.
    } else {
      alert(isVi ? `Đã từ chối đơn đăng ký: ${org.nameVi}` : `Rejected charity application: ${org.nameEn}`);
    }

    const filtered = pendingOrgs.filter(o => o.id !== id);
    localStorage.setItem("donor_pending_orgs", JSON.stringify(filtered));
    this.renderDashboard();
  }

  toggleWalletBlock(address) {
    const isVi = window.currentLang === "vi";
    const blocked = JSON.parse(localStorage.getItem("donor_blocked_wallets") || "[]");
    const addrLower = address.toLowerCase();

    if (blocked.includes(addrLower)) {
      const idx = blocked.indexOf(addrLower);
      blocked.splice(idx, 1);
      alert(isVi ? `Đã mở khóa ví: ${address}` : `Unlocked wallet address: ${address}`);
    } else {
      blocked.push(addrLower);
      alert(isVi ? `Đã khóa ví: ${address} thành công!` : `Suspended wallet address: ${address}`);
      
      // If the currently connected wallet is the blocked one, trigger disconnect!
      if (window.wallet && window.wallet.address.toLowerCase() === addrLower) {
        window.wallet.disconnect();
        window.dispatchEvent(new CustomEvent("walletUpdated"));
        alert(isVi ? "Ví của bạn đã bị ngắt kết nối do lệnh khóa của Admin." : "Your wallet has been disconnected due to administrator suspension.");
      }
    }

    localStorage.setItem("donor_blocked_wallets", JSON.stringify(blocked));
    this.renderDashboard();
  }

  toggleCampaignPause(id) {
    const camps = window.campaigns || [];
    const camp = camps.find(c => c.id === id);
    if (!camp) return;

    camp.paused = camp.paused === true ? false : true;
    localStorage.setItem("donor_campaigns", JSON.stringify(camps));
    window.campaigns = camps;
    
    window.dispatchEvent(new CustomEvent("campaignsUpdated"));
    this.renderDashboard();
  }

  deleteCampaign(id) {
    const isVi = window.currentLang === "vi";
    if (!confirm(isVi ? "Bạn có chắc chắn muốn xóa chiến dịch này không?" : "Are you sure you want to delete this campaign?")) {
      return;
    }

    const camps = window.campaigns || [];
    const filtered = camps.filter(c => c.id !== id);
    localStorage.setItem("donor_campaigns", JSON.stringify(filtered));
    window.campaigns = filtered;

    window.dispatchEvent(new CustomEvent("campaignsUpdated"));
    this.renderDashboard();
  }
}

// Instantiation global
window.dashboard = new DashboardManager();
