// js/auth.js

class SimulatedAuthManager {
  constructor() {
    this.demoAccounts = {
      "donor@chainhope.org": { role: "donor", name: "Jessica" },
      "ngo@chainhope.org": { role: "ngo", name: "Wildlife Rescue & Education" },
      "auditor@chainhope.org": { role: "auditor", name: "CertiK Validator Team" },
      "admin@chainhope.org": { role: "admin", name: "System Control Admin" }
    };
    
    // Load session from localStorage
    const saved = localStorage.getItem("chainhope_session");
    this.session = saved ? JSON.parse(saved) : null;
  }

  login(email, password) {
    email = email.trim().toLowerCase();
    if (password !== "123456") {
      return false;
    }

    if (this.demoAccounts[email]) {
      const user = this.demoAccounts[email];
      this.session = {
        email: email,
        name: user.name,
        role: user.role,
        isWallet: false,
        isAnonymous: false
      };
    } else {
      this.session = {
        email: email,
        name: email.split("@")[0] || "Anonymous Supporter",
        role: "donor",
        isWallet: false,
        isAnonymous: false
      };
    }

    this.saveSession();
    return true;
  }

  loginAsAnonymous() {
    this.session = {
      email: "anonymous@chainhope.org",
      name: "Anonymous Supporter",
      role: "donor",
      isWallet: false,
      isAnonymous: true
    };
    this.saveSession();
    return true;
  }

  loginWithWallet(address) {
    this.session = {
      email: `${address.slice(0, 6)}...${address.slice(-4)}@wallet`,
      name: `Wallet Supporter (${address.slice(0, 6)}...${address.slice(-4)})`,
      role: "donor",
      isWallet: true,
      isAnonymous: false,
      walletAddress: address
    };
    this.saveSession();
    return true;
  }

  logout() {
    this.session = null;
    localStorage.removeItem("chainhope_session");
    window.dispatchEvent(new CustomEvent("authChanged"));
  }

  saveSession() {
    localStorage.setItem("chainhope_session", JSON.stringify(this.session));
    window.dispatchEvent(new CustomEvent("authChanged"));
  }

  isLoggedIn() {
    return this.session !== null;
  }

  getCurrentUser() {
    if (!this.session) return null;
    // Cross-reference demo account roles to prevent client-side privilege escalation / spoofing
    if (this.demoAccounts[this.session.email]) {
      const official = this.demoAccounts[this.session.email];
      if (this.session.role !== official.role) {
        console.warn("Security warning: Local session role mismatch detected! Resetting session.");
        this.logout();
        return null;
      }
    }
    return this.session;
  }
}

// Instantiation global
window.auth = new SimulatedAuthManager();
