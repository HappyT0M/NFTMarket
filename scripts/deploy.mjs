import { network } from "hardhat";
const { ethers } = await network.connect();

async function main() {
  const [deployer] = await ethers.getSigners();  // 获取钱包签名者
  console.log("Deploying contracts with the account:", deployer.address);

  // 获取合约工厂并部署合约
  const NFTMarket = await ethers.getContractFactory("NFTMarket");
  const nftMarket = await NFTMarket.deploy();
  await nftMarket.deployed();

  console.log("NFTMarket deployed to:", nftMarket.address);
}

// 错误处理
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
