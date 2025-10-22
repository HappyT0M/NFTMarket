// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";
import "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";

contract NFTMarket is ERC721URIStorage, Ownable {
    using SafeMath for uint256;
    using EnumerableSet for EnumerableSet.AddressSet;

    // NFT metadata and auction tracking
    uint256 public tokenCounter;
    mapping(uint256 => uint256) public tokenVotes;
    mapping(uint256 => uint256) public tokenCreationTime;
    mapping(uint256 => uint256) public tokenAuctionStartTime;
    mapping(uint256 => uint256) public tokenAuctionEndTime;
    mapping(uint256 => uint256) public tokenStartPrice;
    mapping(uint256 => uint256) public tokenFinalPrice;
    mapping(uint256 => address) public tokenCurrentOwner;
    mapping(uint256 => address) public tokenHighestBidder;
    mapping(uint256 => uint256) public tokenHighestBid;

    // User roles: creator or trader
    EnumerableSet.AddressSet private creators;

    // Events
    event NFTCreated(uint256 tokenId, address creator, string tokenURI);
    event NFTListed(uint256 tokenId, uint256 startPrice);
    event NFTBidPlaced(uint256 tokenId, address bidder, uint256 bidAmount);
    event NFTSold(uint256 tokenId, address buyer, uint256 finalPrice);

    constructor() ERC721("NFTMarket", "NFTM") {
        tokenCounter = 0;
    }

    // Modifier to check if caller is a creator
    modifier onlyCreator() {
        require(creators.contains(msg.sender), "You are not a creator");
        _;
    }

    // Modifier to check if NFT can be listed for sale
    modifier canListForSale(uint256 tokenId) {
        require(ownerOf(tokenId) == msg.sender, "You are not the owner of this NFT");
        require(tokenVotes[tokenId] >= 1000, "NFT not approved for listing");
        _;
    }

    // Function to upload NFT as creator
    function createNFT(string memory _tokenURI) public onlyCreator returns (uint256) {
        uint256 newTokenId = tokenCounter;
        _safeMint(msg.sender, newTokenId);
        _setTokenURI(newTokenId, _tokenURI);
        tokenCounter = tokenCounter.add(1);
        tokenCreationTime[newTokenId] = block.timestamp;

        emit NFTCreated(newTokenId, msg.sender, _tokenURI);
        return newTokenId;
    }

    // Function for creators to upload an NFT for voting
    function uploadNFTForVoting(uint256 tokenId) public {
        require(ownerOf(tokenId) == msg.sender, "You are not the owner of this NFT");
        tokenVotes[tokenId] = 0;
        tokenAuctionStartTime[tokenId] = block.timestamp;
        tokenAuctionEndTime[tokenId] = block.timestamp + 7 days;
    }

    // Function for public voting on whether the NFT should enter the market
    function voteOnNFT(uint256 tokenId, bool vote) public {
        require(block.timestamp < tokenAuctionEndTime[tokenId], "Voting period has ended");
        require(ownerOf(tokenId) != msg.sender, "Owner cannot vote on their own NFT");

        if (vote) {
            tokenVotes[tokenId] = tokenVotes[tokenId].add(1);
        }

        if (tokenVotes[tokenId] >= 1000 && tokenVotes[tokenId] > tokenVotes[tokenId].div(2)) {
            emit NFTListed(tokenId, tokenStartPrice[tokenId]);
        }
    }

    // Function to start auction for a listed NFT
    function startAuction(uint256 tokenId, uint256 startPrice) public canListForSale(tokenId) {
        tokenStartPrice[tokenId] = startPrice;
        tokenAuctionStartTime[tokenId] = block.timestamp;
        tokenAuctionEndTime[tokenId] = block.timestamp + 7 days;

        emit NFTListed(tokenId, startPrice);
    }

    // Function to place a bid on an NFT
    function placeBid(uint256 tokenId) public payable {
        require(block.timestamp < tokenAuctionEndTime[tokenId], "Auction has ended");
        require(msg.value > tokenHighestBid[tokenId], "Bid must be higher than current bid");

        if (tokenHighestBidder[tokenId] != address(0)) {
            // Refund the previous highest bidder
            payable(tokenHighestBidder[tokenId]).transfer(tokenHighestBid[tokenId]);
        }

        tokenHighestBidder[tokenId] = msg.sender;
        tokenHighestBid[tokenId] = msg.value;

        emit NFTBidPlaced(tokenId, msg.sender, msg.value);
    }

    // Function to finalize auction and transfer NFT
    function finalizeAuction(uint256 tokenId) public {
        require(block.timestamp >= tokenAuctionEndTime[tokenId], "Auction has not ended yet");
        require(ownerOf(tokenId) == msg.sender, "You are not the owner of this NFT");
        require(tokenHighestBidder[tokenId] != address(0), "No bids placed");

        uint256 finalPrice = tokenHighestBid[tokenId];
        address winner = tokenHighestBidder[tokenId];

        _transfer(msg.sender, winner, tokenId);
        payable(msg.sender).transfer(finalPrice);

        tokenFinalPrice[tokenId] = finalPrice;
        tokenCurrentOwner[tokenId] = winner;

        emit NFTSold(tokenId, winner, finalPrice);
    }

    // Function to view currently listed NFTs
    function getListedNFTs() public view returns (uint256[] memory) {
        uint256[] memory listedNFTs = new uint256[](tokenCounter);
        uint256 counter = 0;

        for (uint256 i = 0; i < tokenCounter; i++) {
            if (tokenHighestBidder[i] != address(0)) {
                listedNFTs[counter] = i;
                counter++;
            }
        }

        return listedNFTs;
    }

    // Function to add a new creator
    function addCreator(address newCreator) public onlyOwner {
        creators.add(newCreator);
    }

    // Function to remove a creator
    function removeCreator(address creator) public onlyOwner {
        creators.remove(creator);
    }
}
