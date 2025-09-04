
export const CONTRACT_ADDRESS = process.env.REACT_APP_CONTRACT_ADDRESS || ""; // 替换为您的合约地址

// 合约ABI - 从编译后的合约中获取
export const CONTRACT_ABI = [
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "packetId",
				"type": "uint256"
			}
		],
		"name": "claimRedPacket",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "count",
				"type": "uint256"
			},
			{
				"internalType": "bool",
				"name": "isRandom",
				"type": "bool"
			}
		],
		"name": "createRedPacket",
		"outputs": [],
		"stateMutability": "payable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "claimRecords",
		"outputs": [
			{
				"internalType": "address",
				"name": "claimer",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "amount",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "claimTime",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "packetId",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "index",
				"type": "uint256"
			}
		],
		"name": "getClaimRecord",
		"outputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "packetId",
				"type": "uint256"
			}
		],
		"name": "getClaimRecordsCount",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "getTotalPacketCount",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "user",
				"type": "address"
			}
		],
		"name": "getUserCreatedPacketsCount",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "packetIdCounter",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "packets",
		"outputs": [
			{
				"internalType": "address",
				"name": "creator",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "totalAmount",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "totalCount",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "remaining",
				"type": "uint256"
			},
			{
				"internalType": "bool",
				"name": "isRandom",
				"type": "bool"
			},
			{
				"internalType": "bool",
				"name": "isClaimedAll",
				"type": "bool"
			},
			{
				"internalType": "uint256",
				"name": "createTime",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "userCreatedPackets",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	}
]


// 多环境配置
const NETWORKS = {
  // 本地 Hardhat 网络
  localhost: {
    name: "Hardhat Local",
    chainId: 31337,
    rpcUrl: "http://localhost:8545",
    contractAddress: "0x5FbDB2315678afecb367f032d93F642f64180aa3", // 🔥 本地部署地址
    explorerUrl: "http://localhost:8545"
  },
  
  // Sepolia 测试网
  sepolia: {
    name: "Sepolia Testnet", 
    chainId: 11155111,
    rpcUrl: "https://sepolia.infura.io/v3/YOUR_PROJECT_ID",
    contractAddress: process.env.CONTRACT_ADDRESS, // 🔥 替换为您的实际部署地址
    explorerUrl: "https://sepolia.etherscan.io"
  },
  
  // 主网（生产环境）
  mainnet: {
    name: "Ethereum Mainnet",
    chainId: 1,
    contractAddress: "0x您的主网合约地址",
    explorerUrl: "https://etherscan.io"
  }
};

// 自动检测网络配置的函数
export const getNetworkConfig = (chainId) => {
  const networkEntries = Object.entries(NETWORKS);
  for (const [key, config] of networkEntries) {
    if (config.chainId === chainId) {
      return config;
    }
  }
  
  // 如果没有找到匹配的网络，返回默认配置
  return {
    name: `Unknown Network (Chain ID: ${chainId})`,
    chainId: chainId,
    contractAddress: "0x0000000000000000000000000000000000000000",
    explorerUrl: "#"
  };
};
