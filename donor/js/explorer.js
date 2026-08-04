// js/explorer.js

class BlockchainExplorer {
  constructor() {
    this.transactions = [];
    this.loadFromStorage();
  }

  loadFromStorage() {
    const saved = localStorage.getItem("donor_blockchain_txs");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length < window.defaultTransactions.length) {
          this.transactions = [...window.defaultTransactions];
          this.saveToStorage();
        } else {
          this.transactions = parsed;
        }
      } catch (e) {
        console.error("Error loading transactions:", e);
        this.transactions = [...window.defaultTransactions];
      }
    } else {
      this.transactions = [...window.defaultTransactions];
      this.saveToStorage();
    }
  }

  saveToStorage() {
    localStorage.setItem("donor_blockchain_txs", JSON.stringify(this.transactions));
  }

  addTransaction(donor, recipient, campaignId, coin, amountCrypto, amountUSD, allocation = null, supportMessage = "") {
    const randomHash = "0x" + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join("");
    
    // Default allocations if not provided
    if (!allocation) {
      allocation = {
        food: 40,
        medical: 30,
        logistics: 30
      };
    }

    const newTx = {
      txHash: randomHash,
      timestamp: new Date().toISOString(),
      donor: donor || "Anonymous",
      recipient: recipient,
      campaignId: campaignId,
      coin: coin,
      amountCrypto: parseFloat(amountCrypto),
      amountUSD: parseFloat(amountUSD),
      status: "confirmed", // will auto transition to 'allocated' over time or directly
      allocation: allocation,
      blockNumber: Math.floor(18000000 + Math.random() * 100000),
      gasUsed: Math.floor(21000 + Math.random() * 45000),
      supportMessage: supportMessage
    };

    this.transactions.unshift(newTx); // Add to beginning of ledger
    this.saveToStorage();

    // Setup an automatic transition to 'allocated' in 15 seconds to simulate real-world logistics update!
    setTimeout(() => {
      newTx.status = "allocated";
      this.saveToStorage();
      window.dispatchEvent(new CustomEvent("ledgerUpdated"));
    }, 15000);

    window.dispatchEvent(new CustomEvent("ledgerUpdated"));
    return newTx;
  }

  getAll() {
    return this.transactions;
  }

  getByHash(hash) {
    return this.transactions.find(tx => tx.txHash.toLowerCase() === hash.toLowerCase());
  }

  search(query) {
    if (!query) return this.transactions;
    query = query.toLowerCase().trim();
    return this.transactions.filter(tx => 
      tx.txHash.toLowerCase().includes(query) ||
      tx.donor.toLowerCase().includes(query) ||
      tx.recipient.toLowerCase().includes(query) ||
      tx.coin.toLowerCase().includes(query) ||
      (tx.campaignId && tx.campaignId.toLowerCase().includes(query))
    );
  }
}

// Instantiation global
window.explorer = new BlockchainExplorer();
