// js/wallet.js

class SimulatedWallet {
  constructor() {
    this.isConnected = false;
    this.walletType = null; // 'metamask' | 'phantom' | 'trustwallet'
    this.address = null;
    this.balances = {
      BTC: 0.15,
      ETH: 4.5,
      SOL: 45.0,
      USDC: 5000.0,
      USDT: 5000.0
    };
    
    this.loadFromStorage();
  }

  loadFromStorage() {
    const saved = localStorage.getItem("donor_wallet_state");
    if (saved) {
      try {
        const state = JSON.parse(saved);
        this.isConnected = state.isConnected;
        this.walletType = state.walletType;
        this.address = state.address;
        this.balances = state.balances || this.balances;
      } catch (e) {
        console.error("Error loading wallet state:", e);
      }
    }
  }

  saveToStorage() {
    localStorage.setItem("donor_wallet_state", JSON.stringify({
      isConnected: this.isConnected,
      walletType: this.walletType,
      address: this.address,
      balances: this.balances
    }));
  }

  connect(type) {
    this.isConnected = true;
    this.walletType = type;
    
    if (type === "phantom") {
      // Solana Address style
      this.address = "7kF8hP2Q4zLsYtX4P1aW3bC5dE6fG7hI8jK9mL0nOpQr";
    } else {
      // EVM Address style (MetaMask, Trust Wallet)
      this.address = "0x98A94CbD629dF3B77aDbCc8a64DE57A9188eCdA5";
    }
    
    this.saveToStorage();
    this.dispatchUpdateEvent();
    return this.address;
  }

  disconnect() {
    this.isConnected = false;
    this.walletType = null;
    this.address = null;
    this.saveToStorage();
    this.dispatchUpdateEvent();
  }

  faucet(coin) {
    const amount = {
      BTC: 0.05,
      ETH: 1.0,
      SOL: 10.0,
      USDC: 1000.0,
      USDT: 1000.0
    }[coin] || 10;

    this.balances[coin] += amount;
    this.saveToStorage();
    this.dispatchUpdateEvent();
    return amount;
  }

  deduct(coin, amount) {
    if (this.balances[coin] >= amount) {
      this.balances[coin] -= amount;
      this.saveToStorage();
      this.dispatchUpdateEvent();
      return true;
    }
    return false;
  }

  dispatchUpdateEvent() {
    const event = new CustomEvent("walletUpdated", { detail: this });
    window.dispatchEvent(event);
  }
}

// Instantiation global
window.wallet = new SimulatedWallet();
