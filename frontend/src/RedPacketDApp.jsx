import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Wallet, Gift, Users, Clock, TrendingUp, ChevronDown, Copy, ExternalLink, AlertCircle, CheckCircle, Eye } from 'lucide-react';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from './config/contract';

const RedPacketDApp = () => {
  const [account, setAccount] = useState('');
  const [balance, setBalance] = useState('0');
  const [network, setNetwork] = useState('');
  const [showWalletDropdown, setShowWalletDropdown] = useState(false);
  const [packets, setPackets] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRecordsModal, setShowRecordsModal] = useState(false);
  const [selectedPacketRecords, setSelectedPacketRecords] = useState([]);
  const [createForm, setCreateForm] = useState({
    amount: '',
    count: '',
    isRandom: true
  });
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [contract, setContract] = useState(null);
  const [provider, setProvider] = useState(null);
  const [userStats, setUserStats] = useState({
    created: 0,
    claimed: 0,
    totalEarned: '0'
  });

  useEffect(() => {
    checkConnection();
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);
    }
    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, []);

  useEffect(() => {
    if (account && contract) {
      loadPackets();
      loadUserStats();
    }
  }, [account, contract]);

  const checkConnection = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (accounts.length > 0) {
          await connectWallet();
        }
      } catch (error) {
        console.error('检查连接状态失败:', error);
      }
    }
  };

  const disconnectWallet = () => {
    setAccount('');
    setBalance('0');
    setNetwork('');
    setContract(null);
    setProvider(null);
    setPackets([]);
    setUserStats({
      created: 0,
      claimed: 0,
      totalEarned: '0'
    });
    setShowWalletDropdown(false);
    showNotification('钱包已断开连接', 'success');
  };

  const handleAccountsChanged = (accounts) => {
    if (accounts.length === 0) {
      disconnectWallet();
    } else if (accounts[0] !== account) {
      connectWallet();
    }
  };

  const handleChainChanged = () => {
    window.location.reload();
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const connectWallet = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        setLoading(true);
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        
        setProvider(provider);
        setContract(contract);
        setAccount(accounts[0]);
        
        // 获取余额
        const balance = await provider.getBalance(accounts[0]);
        setBalance(ethers.formatEther(balance));
        
        // 获取网络
        const network = await provider.getNetwork();
        setNetwork(network.chainId === 11155111n ? 'Sepolia Testnet' : `Chain ID: ${network.chainId}`);
        
        showNotification('钱包连接成功!', 'success');
      } catch (error) {
        console.error('连接钱包失败:', error);
        showNotification('连接钱包失败', 'error');
      } finally {
        setLoading(false);
      }
    } else {
      showNotification('请安装MetaMask钱包', 'error');
    }
  };

  const loadPackets = async () => {
    if (!contract) return;
    
    try {
      const totalCount = await contract.getTotalPacketCount();
      const packets = [];
      
      for (let i = 0; i < totalCount; i++) {
        try {
          const packet = await contract.packets(i);
          if (packet.creator !== '0x0000000000000000000000000000000000000000') {
            packets.push({
              id: i,
              creator: packet.creator,
              totalAmount: ethers.formatEther(packet.totalAmount),
              totalCount: Number(packet.totalCount),
              remaining: Number(packet.remaining),
              isRandom: packet.isRandom,
              isClaimedAll: packet.isClaimedAll,
              createTime: Number(packet.createTime) * 1000
            });
          }
        } catch (error) {
          console.error(`获取红包 ${i} 失败:`, error);
        }
      }
      
      setPackets(packets.reverse()); // 最新的在前面
    } catch (error) {
      console.error('加载红包列表失败:', error);
      showNotification('加载红包列表失败', 'error');
    }
  };

  const loadUserStats = async () => {
    if (!contract || !account) return;
    
    try {
      // 获取用户创建的红包数量
      const createdCount = await contract.getUserCreatedPacketsCount(account);
      
      // 计算用户领取的红包数量和总收益
      let claimedCount = 0;
      let totalEarned = 0n;
      
      const totalPacketCount = await contract.getTotalPacketCount();
      
      for (let i = 0; i < totalPacketCount; i++) {
        try {
          const recordsCount = await contract.getClaimRecordsCount(i);
          
          for (let j = 0; j < recordsCount; j++) {
            try {
              const [claimer, amount, claimTime] = await contract.getClaimRecord(i, j);
              
              if (claimer.toLowerCase() === account.toLowerCase()) {
                claimedCount++;
                totalEarned += amount;
              }
            } catch (error) {
              console.error(`获取领取记录失败 (红包${i}, 记录${j}):`, error);
            }
          }
        } catch (error) {
          console.error(`获取红包${i}记录数量失败:`, error);
        }
      }
      
      setUserStats({
        created: Number(createdCount),
        claimed: claimedCount,
        totalEarned: ethers.formatEther(totalEarned)
      });
    } catch (error) {
      console.error('加载用户统计失败:', error);
    }
  };

  const loadPacketRecords = async (packetId) => {
    if (!contract) return [];
    
    try {
      const recordsCount = await contract.getClaimRecordsCount(packetId);
      const records = [];
      
      for (let i = 0; i < recordsCount; i++) {
        try {
          const [claimer, amount, claimTime] = await contract.getClaimRecord(packetId, i);
          records.push({
            claimer,
            amount: ethers.formatEther(amount),
            claimTime: Number(claimTime) * 1000
          });
        } catch (error) {
          console.error(`获取领取记录失败 (记录${i}):`, error);
        }
      }
      
      return records.reverse(); // 最新的在前面
    } catch (error) {
      console.error('加载红包记录失败:', error);
      return [];
    }
  };

  const showPacketRecords = async (packetId) => {
    setLoading(true);
    try {
      const records = await loadPacketRecords(packetId);
      setSelectedPacketRecords(records);
      setShowRecordsModal(true);
    } catch (error) {
      showNotification('加载领取记录失败', 'error');
    } finally {
      setLoading(false);
    }
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatTime = (timestamp) => {
    const diff = Date.now() - timestamp;
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    if (hours > 0) return `${hours}小时前`;
    return `${minutes}分钟前`;
  };

  const formatDateTime = (timestamp) => {
    return new Date(timestamp).toLocaleString('zh-CN');
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      showNotification('已复制到剪贴板', 'success');
    } catch (error) {
      showNotification('复制失败', 'error');
    }
  };

  const handleCreatePacket = async () => {
    if (!createForm.amount || !createForm.count || !contract) {
      showNotification('请填写完整信息', 'error');
      return;
    }
    
    try {
      setLoading(true);
      const amount = ethers.parseEther(createForm.amount);
      const count = parseInt(createForm.count);
      
      const tx = await contract.createRedPacket(count, createForm.isRandom, {
        value: amount
      });
      
      showNotification('正在创建红包，请等待交易确认...', 'info');
      await tx.wait();
      
      showNotification('红包创建成功!', 'success');
      setShowCreateModal(false);
      setCreateForm({ amount: '', count: '', isRandom: true });
      
      // 重新加载数据
      await loadPackets();
      await loadUserStats();
      
      // 更新余额
      const balance = await provider.getBalance(account);
      setBalance(ethers.formatEther(balance));
      
    } catch (error) {
      console.error('创建红包失败:', error);
      if (error.code === 'ACTION_REJECTED') {
        showNotification('用户取消了交易', 'error');
      } else if (error.reason) {
        showNotification(`创建失败: ${error.reason}`, 'error');
      } else {
        showNotification('创建红包失败', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClaimPacket = async (packetId) => {
    if (!contract) return;
    
    try {
      setLoading(true);
      const tx = await contract.claimRedPacket(packetId);
      
      showNotification('正在领取红包，请等待交易确认...', 'info');
      await tx.wait();
      
      showNotification('红包领取成功!', 'success');
      
      // 重新加载数据
      await loadPackets();
      await loadUserStats();
      
      // 更新余额
      const balance = await provider.getBalance(account);
      setBalance(ethers.formatEther(balance));
      
    } catch (error) {
      console.error('领取红包失败:', error);
      if (error.code === 'ACTION_REJECTED') {
        showNotification('用户取消了交易', 'error');
      } else if (error.reason) {
        showNotification(`领取失败: ${error.reason}`, 'error');
      } else {
        showNotification('领取红包失败', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const canClaimPacket = (packet) => {
    return packet.remaining > 0 && 
           !packet.isClaimedAll && 
           packet.creator.toLowerCase() !== account.toLowerCase();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-pink-50 to-orange-50">
      {/* 通知组件 */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg flex items-center space-x-2 ${
          notification.type === 'success' ? 'bg-green-500 text-white' :
          notification.type === 'error' ? 'bg-red-500 text-white' :
          'bg-blue-500 text-white'
        }`}>
          {notification.type === 'success' ? <CheckCircle className="w-5 h-5" /> :
           notification.type === 'error' ? <AlertCircle className="w-5 h-5" /> :
           <AlertCircle className="w-5 h-5" />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Loading遮罩 */}
      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 flex items-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-500"></div>
            <span>处理中...</span>
          </div>
        </div>
      )}

      {/* 头部导航 */}
      <header className="bg-white/80 backdrop-blur-md border-b border-red-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-pink-500 rounded-xl flex items-center justify-center">
                <Gift className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
                  红包DApp
                </h1>
                <p className="text-xs text-gray-500">Sepolia Testnet</p>
              </div>
            </div>
            
            {!account ? (
              <button
                onClick={connectWallet}
                disabled={loading}
                className="flex items-center space-x-2 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white px-4 py-2 rounded-xl font-medium transition-all duration-300 shadow-lg hover:shadow-red-200 disabled:opacity-50"
              >
                <Wallet className="w-4 h-4" />
                <span>连接钱包</span>
              </button>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setShowWalletDropdown(!showWalletDropdown)}
                  className="flex items-center space-x-2 bg-white border border-red-200 hover:border-red-300 px-4 py-2 rounded-xl font-medium transition-all duration-300 shadow-sm"
                >
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>{formatAddress(account)}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                
                {showWalletDropdown && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 p-4 z-50">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">钱包地址</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-sm">{formatAddress(account)}</span>
                          <button onClick={() => copyToClipboard(account)}>
                            <Copy className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">余额</span>
                        <span className="font-medium">{parseFloat(balance).toFixed(4)} ETH</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">网络</span>
                        <span className="text-sm text-green-600">{network}</span>
                      </div>
                      <hr className="my-2" />
                      <div className="space-y-2">
                        <button 
                          onClick={() => window.open(`https://sepolia.etherscan.io/address/${account}`, '_blank')}
                          className="w-full flex items-center justify-center space-x-2 text-blue-600 hover:text-blue-700 py-2.5 rounded-lg hover:bg-blue-50 transition-colors border border-blue-200 hover:border-blue-300"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span className="font-medium">在区块浏览器查看</span>
                        </button>  
                        <button 
                          onClick={disconnectWallet}
                          className="w-full flex items-center justify-center space-x-2 text-red-600 hover:text-red-700 py-2.5 rounded-lg hover:bg-red-50 transition-colors border border-red-200 hover:border-red-300 font-medium"
                        >
                          <Wallet className="w-4 h-4" />
                          <span>断开钱包连接</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 主要内容 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!account ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Wallet className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">欢迎来到红包DApp</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              连接您的钱包开始创建和领取红包，体验去中心化的红包乐趣
            </p>
            <button
              onClick={connectWallet}
              disabled={loading}
              className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 shadow-lg hover:shadow-red-200 disabled:opacity-50"
            >
              连接钱包开始
            </button>
          </div>
        ) : (
          <div>
            {/* 统计卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-xl p-6 shadow-sm border border-red-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">创建的红包</p>
                    <p className="text-2xl font-bold text-red-600">{userStats.created}</p>
                  </div>
                  <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                    <Gift className="w-6 h-6 text-red-600" />
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-xl p-6 shadow-sm border border-orange-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">领取的红包</p>
                    <p className="text-2xl font-bold text-orange-600">{userStats.claimed}</p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-xl p-6 shadow-sm border border-pink-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">总收益</p>
                    <p className="text-2xl font-bold text-pink-600">{parseFloat(userStats.totalEarned).toFixed(4)} ETH</p>
                  </div>
                  <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-pink-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex justify-center mb-8">
              <button
                onClick={() => setShowCreateModal(true)}
                disabled={loading}
                className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 shadow-lg hover:shadow-red-200 flex items-center space-x-2 disabled:opacity-50"
              >
                <Gift className="w-5 h-5" />
                <span>创建红包</span>
              </button>
            </div>

            {/* 红包列表 */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900">红包列表</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {packets.length === 0 ? (
                  <div className="p-12 text-center text-gray-500">
                    <Gift className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>暂无红包，创建第一个红包吧！</p>
                  </div>
                ) : (
                  packets.map((packet) => (
                    <div key={packet.id} className="p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-4 mb-2">
                            <div className="w-10 h-10 bg-gradient-to-r from-red-400 to-pink-400 rounded-lg flex items-center justify-center">
                              <Gift className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {formatAddress(packet.creator)} 创建的红包
                              </p>
                              <div className="flex items-center space-x-4 text-sm text-gray-600">
                                <span>总金额: {parseFloat(packet.totalAmount).toFixed(4)} ETH</span>
                                <span>共 {packet.totalCount} 个</span>
                                <span className={packet.remaining > 0 ? 'text-green-600' : 'text-gray-400'}>
                                  剩余 {packet.remaining} 个
                                </span>
                                <span className="flex items-center space-x-1">
                                  <Clock className="w-3 h-3" />
                                  <span>{formatTime(packet.createTime)}</span>
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              packet.isRandom 
                                ? 'bg-purple-100 text-purple-700' 
                                : 'bg-blue-100 text-blue-700'
                            }`}>
                              {packet.isRandom ? '随机红包' : '平均红包'}
                            </span>
                            {packet.remaining === 0 && (
                              <span className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
                                已抢完
                              </span>
                            )}
                            {packet.creator.toLowerCase() === account.toLowerCase() && (
                              <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full">
                                我创建的
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div className="ml-4 flex items-center space-x-2">
                          <button
                            onClick={() => showPacketRecords(packet.id)}
                            disabled={loading}
                            className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors border border-blue-200 hover:border-blue-300 text-sm disabled:opacity-50"
                          >
                            <Eye className="w-4 h-4" />
                            <span>领取记录</span>
                          </button>
                          {canClaimPacket(packet) ? (
                            <button
                              onClick={() => handleClaimPacket(packet.id)}
                              disabled={loading}
                              className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 disabled:opacity-50"
                            >
                              抢红包
                            </button>
                          ) : packet.creator.toLowerCase() === account.toLowerCase() ? (
                            <span className="text-gray-500 text-sm">我的红包</span>
                          ) : (
                            <span className="text-gray-400 text-sm">已结束</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 创建红包模态框 */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">创建红包</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  红包金额 (ETH)
                </label>
                <input
                  type="number"
                  step="0.001"
                  placeholder="0.1"
                  value={createForm.amount}
                  onChange={(e) => setCreateForm({...createForm, amount: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  红包个数
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  placeholder="5"
                  value={createForm.count}
                  onChange={(e) => setCreateForm({...createForm, count: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  分配方式
                </label>
                <div className="flex space-x-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      checked={createForm.isRandom}
                      onChange={() => setCreateForm({...createForm, isRandom: true})}
                      className="mr-2"
                    />
                    <span className="text-sm">随机分配</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      checked={!createForm.isRandom}
                      onChange={() => setCreateForm({...createForm, isRandom: false})}
                      className="mr-2"
                    />
                    <span className="text-sm">平均分配</span>
                  </label>
                </div>
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCreatePacket}
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 disabled:opacity-50"
              >
                创建红包
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 领取记录模态框 */}
      {showRecordsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">领取记录</h3>
                <button
                  onClick={() => setShowRecordsModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div className="overflow-y-auto max-h-96">
              {selectedPacketRecords.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>暂无领取记录</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {selectedPacketRecords.map((record, index) => (
                    <div key={index} className="p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-gradient-to-r from-green-400 to-blue-400 rounded-full flex items-center justify-center">
                            <Users className="w-4 h-4 text-white" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {formatAddress(record.claimer)}
                              {record.claimer.toLowerCase() === account.toLowerCase() && (
                                <span className="ml-2 px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                                  我
                                </span>
                              )}
                            </p>
                            <p className="text-sm text-gray-500">
                              {formatDateTime(record.claimTime)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-green-600">
                            +{parseFloat(record.amount).toFixed(4)} ETH
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {selectedPacketRecords.length > 0 && (
              <div className="p-4 bg-gray-50 border-t border-gray-100">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">总计 {selectedPacketRecords.length} 次领取</span>
                  <span className="font-semibold text-gray-900">
                    共 {selectedPacketRecords.reduce((sum, record) => sum + parseFloat(record.amount), 0).toFixed(4)} ETH
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RedPacketDApp;