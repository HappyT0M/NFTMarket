import { expect } from "chai";
import { network } from "hardhat";
const { ethers } = await network.connect();

describe("NFTMarket", function () {
  let nftMarket;
  let owner;
  let creator;
  let bidder;
  let nonCreator;
  let tokenId;

  beforeEach(async function () {
    [owner, creator, bidder, nonCreator] = await ethers.getSigners();

    // 获取合约工厂
    const NFTMarket = await ethers.getContractFactory("NFTMarket");
    
    // 部署合约
    nftMarket = await NFTMarket.deploy();
    
    // 等待合约部署完成
    await nftMarket.deployed();

    // 这里是模拟创作者上传NFT等其他操作
    const tokenURI = "https://example.com/token-uri";
    tokenId = await nftMarket.createNFT(tokenURI);
  });

  it("应允许创作者上传NFT", async function () {
    const ownerOfToken = await nftMarket.ownerOf(tokenId);
    expect(ownerOfToken).to.equal(creator.address);
  });

  it("应允许投票是否允许NFT流通", async function () {
    // 上传NFT进入投票
    await nftMarket.uploadNFTForVoting(tokenId);
    expect(await nftMarket.tokenVotes(tokenId)).to.equal(0);

    // 非创作者进行投票
    await nftMarket.connect(nonCreator).voteOnNFT(tokenId, true);
    expect(await nftMarket.tokenVotes(tokenId)).to.equal(1);
  });

  it("应允许进行竞拍", async function () {
    await nftMarket.startAuction(tokenId, ethers.utils.parseEther("1"));

    // 出价
    await nftMarket.connect(bidder).placeBid(tokenId, { value: ethers.utils.parseEther("2") });

    const highestBid = await nftMarket.tokenHighestBid(tokenId);
    const highestBidder = await nftMarket.tokenHighestBidder(tokenId);

    expect(highestBid).to.equal(ethers.utils.parseEther("2"));
    expect(highestBidder).to.equal(bidder.address);
  });

  it("应允许最终拍卖并转移NFT", async function () {
    await nftMarket.startAuction(tokenId, ethers.utils.parseEther("1"));

    // 竞拍
    await nftMarket.connect(bidder).placeBid(tokenId, { value: ethers.utils.parseEther("2") });

    // 完成拍卖
    await nftMarket.connect(creator).finalizeAuction(tokenId);

    const newOwner = await nftMarket.ownerOf(tokenId);
    expect(newOwner).to.equal(bidder.address);
  });

  it("应允许查看已上架NFT", async function () {
    await nftMarket.startAuction(tokenId, ethers.utils.parseEther("1"));
    const listedNFTs = await nftMarket.getListedNFTs();
    expect(listedNFTs.length).to.equal(1);
    expect(listedNFTs[0]).to.equal(tokenId);
  });
});
