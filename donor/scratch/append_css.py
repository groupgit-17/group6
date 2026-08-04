# scratch/append_css.py
with open("css/style.css", "r") as f:
    content = f.read()

additional_css = """  .badges-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .dash-stats-row {
    grid-template-columns: 1fr;
  }
}

/* --- Role Tabs Bar Selector --- */
.dashboard-role-tabs-bar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  border-bottom: 2px solid var(--border-color);
  padding-bottom: 15px;
  margin-bottom: 30px;
}

.role-tab {
  background-color: var(--bg-ivory);
  border: 1px solid var(--border-color);
  color: var(--text-dark);
  padding: 10px 18px;
  border-radius: 30px;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.role-tab:hover {
  border-color: var(--accent-gold);
  transform: translateY(-1px);
}

.role-tab.active {
  background-color: var(--primary);
  border-color: var(--primary);
  color: white !important;
  box-shadow: 0 4px 12px rgba(17, 63, 61, 0.15);
}

.role-tab.active i {
  color: white !important;
}

/* --- Dynamic Flow Step Details Card --- */
.flow-step-details-card {
  margin-top: 20px;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-ivory);
  animation: fadeIn 0.3s ease;
}

.flow-node.clickable {
  cursor: pointer;
  transition: all 0.2s ease;
}

.flow-node.clickable:hover {
  transform: translateY(-2px);
  opacity: 1;
}

.flow-node.clickable:hover .flow-node-icon {
  background-color: var(--accent-gold);
  color: white !important;
  border-color: var(--accent-gold);
  box-shadow: 0 0 15px rgba(197, 168, 128, 0.4);
}

/* --- Proof Documents & Images --- */
.proof-document-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background-color: var(--accent-gold-light);
  border: 1px dashed var(--accent-gold);
  color: var(--primary);
  border-radius: 6px;
  font-size: 0.85rem;
  text-decoration: none;
  font-weight: 600;
  margin-top: 10px;
  transition: all 0.2s ease;
}

.proof-document-link:hover {
  background-color: var(--accent-gold);
  color: white;
}

.proof-photo-thumbnail {
  width: 100%;
  max-width: 320px;
  height: auto;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  margin-top: 12px;
  box-shadow: 0 4px 10px rgba(0,0,0,0.05);
}

/* --- Admin Management Components --- */
.admin-org-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background-color: white;
  margin-bottom: 12px;
}

.admin-action-group {
  display: flex;
  gap: 8px;
}

.admin-wallet-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 15px;
}

.admin-wallet-table th, .admin-wallet-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid var(--border-color);
}
"""

with open("css/style.css", "w") as f:
    f.write(content.strip() + "\n\n" + additional_css.strip() + "\n")

print("CSS appended successfully!")
