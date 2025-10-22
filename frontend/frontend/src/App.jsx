import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';

// NFTMarket智能合约的ABI和部署地址
const contractAddress = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';  // 替换成你的合约地址
const contractABI = [
  {
    "inputs": [],
    "name": "getNFTMarketAddress",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getAvailableNFTs",
    "outputs": [
      {
        "internalType": "uint256[]",
        "name": "",
        "type": "uint256[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "nftId",
        "type": "uint256"
      }
    ],
    "name": "buyNFT",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
];

function App() {
  const [nftMarketAddress, setNftMarketAddress] = useState('');
  const [availableNFTs, setAvailableNFTs] = useState([]);
  const [account, setAccount] = useState('');
  const [provider, setProvider] = useState(null);

  
  // 连接MetaMask钱包
  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        // 从window.ethereum创建一个新的BrowserProvider，这是Ethers v6的推荐方式
        const provider = new ethers.BrowserProvider(window.ethereum);
        setProvider(provider);

        // 请求用户授权连接账户
        const accounts = await provider.send("eth_requestAccounts", []);
        const signer = await provider.getSigner();
        const currentAccount = await signer.getAddress();
        setAccount(currentAccount);
        
        // 创建合约实例
        const votingContract = new ethers.Contract(contractAddress, contractABI, signer);
        setContract(votingContract);

      } catch (error) {
        console.error("Error connecting to MetaMask:", error);
      }
    } else {
      alert("Please install MetaMask!");
    }
  }

  
  useEffect(() => {
    if (window.ethereum) {
      const web3Provider = new ethers.providers.Web3Provider(window.ethereum);
      setProvider(web3Provider);

      window.ethereum.request({ method: 'eth_requestAccounts' }).then((accounts) => {
        setAccount(accounts[0]);
      }).catch((error) => {
        console.error("User denied account access:", error);
      });
    } else {
      alert('Please install MetaMask!');
    }
  }, []);

  useEffect(() => {
    if (provider && account) {
      const nftMarketContract = new ethers.Contract(contractAddress, contractABI, provider.getSigner());

      // 获取市场地址
      nftMarketContract.getNFTMarketAddress().then((address) => {
        setNftMarketAddress(address);
      });

      // 获取可用的NFT列表
      nftMarketContract.getAvailableNFTs().then((nfts) => {
        setAvailableNFTs(nfts);
      });
    }
  }, [provider, account]);

  const handleBuyNFT = async (nftId) => {
    if (!provider || !account) return;

    const nftMarketContract = new ethers.Contract(contractAddress, contractABI, provider.getSigner());
    try {
      const tx = await nftMarketContract.buyNFT(nftId, {
        value: ethers.utils.parseEther('0.1') // 假设每个NFT的价格是0.1 ETH
      });
      await tx.wait();
      alert('NFT bought successfully!');
    } catch (error) {
      console.error('Transaction failed:', error);
      alert('Transaction failed!');
    }
  };

  return (
    <div className="App">
      <h1>NFT Market</h1>
      <p>Your account: {account}</p>
      <p>Market Address: {nftMarketAddress || 'Loading...'}</p>

      <h2>Available NFTs</h2>
      {availableNFTs.length === 0 ? (
        <p>No NFTs available</p>
      ) : (
        <ul>
          {availableNFTs.map((nftId) => (
            <li key={nftId}>
              <span>NFT ID: {nftId}</span>
              <button onClick={() => handleBuyNFT(nftId)}>Buy NFT</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;
