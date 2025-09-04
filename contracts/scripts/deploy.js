const hre = require("hardhat");

async function main() {
  console.log("开始部署 RedPacket 合约...");
  
  // 获取部署者账户信息
  const [deployer] = await hre.ethers.getSigners();
  console.log("部署账户:", deployer.address);
  
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("账户余额:", hre.ethers.formatEther(balance), "ETH");
  
  // 获取合约工厂
  const RedPacket = await hre.ethers.getContractFactory("RedPacket");
  
  // 部署合约
  const redPacket = await RedPacket.deploy();
  console.log("RedPacket 合约部署中...");
  
  // 等待部署完成（新版本语法）
  await redPacket.waitForDeployment();
  
  // 获取合约地址（新版本语法）
  const contractAddress = await redPacket.getAddress();
  
  console.log(`✅ RedPacket 合约已部署到: ${contractAddress}`);
  console.log(`🌐 网络: ${hre.network.name}`);
  
  // 如果是 Sepolia 测试网，提供 Etherscan 链接
  if (hre.network.name === "sepolia") {
    console.log(`🔗 Etherscan: https://sepolia.etherscan.io/address/${contractAddress}`);
  }
  
  // 验证合约是否正确部署
  try {
    const totalCount = await redPacket.getTotalPacketCount();
    console.log("🧪 合约功能测试通过，初始红包数量:", totalCount.toString());
  } catch (error) {
    console.log("⚠️ 合约功能测试失败:", error.message);
  }
}

// 执行部署
main().catch((error) => {
  console.error("❌ 部署失败:", error);
  process.exitCode = 1;
});