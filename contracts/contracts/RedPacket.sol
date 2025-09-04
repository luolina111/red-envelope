// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title 红包智能合约
 * @dev 一个简单的去中心化红包系统，支持创建红包、抢红包和查询记录
 */
contract RedPacket {
    // 红包结构体 - 存储单个红包的所有信息
    struct Packet {
        address creator;      // 红包创建者地址
        uint256 totalAmount;  // 红包总金额(wei)
        uint256 totalCount;   // 红包总个数
        uint256 remaining;    // 剩余红包个数
        bool isRandom;        // 是否随机分配金额
        bool isClaimedAll;    // 是否已全部领取
        uint256 createTime;   // 创建时间戳
    }
    
    // 领取记录结构体 - 存储每个红包的领取信息
    struct ClaimRecord {
        address claimer;      // 领取者地址
        uint256 amount;       // 领取金额(wei)
        uint256 claimTime;    // 领取时间戳
    }
    
    // 红包ID计数器 - 用于生成唯一红包ID
    uint256 public packetIdCounter;
    
    // 存储所有红包 - 红包ID => 红包信息
    mapping(uint256 => Packet) public packets;
    
    // 存储红包领取记录 - 红包ID => 领取记录数组
    mapping(uint256 => ClaimRecord[]) public claimRecords;
    
    // 记录用户创建的红包ID - 用户地址 => 红包ID数组
    mapping(address => uint256[]) public userCreatedPackets;

        // 新增：返回红包总数的方法（前端需要用）
    function getTotalPacketCount() external view returns (uint256) {
        return packetIdCounter; // 直接返回当前的红包ID计数器（等于已创建的红包总数）
    }
    
    /**
     * @dev 创建新红包
     * @param count 红包个数
     * @param isRandom 是否随机分配金额
     */
    function createRedPacket(uint256 count, bool isRandom) external payable {
        // 验证输入参数
        require(count > 0, unicode"红包个数必须大于0");
        require(msg.value > 0, unicode"红包金额必须大于0");
        require(count <= 100, unicode"红包个数不能超过100");
        
        // 计算每个红包的最小金额（防止出现0金额的红包）
        uint256 minAmount = msg.value / (count * 10); // 至少为总金额的1/10
        require(minAmount > 0, unicode"金额过小，无法分配");
        
        // 创建新红包
        uint256 packetId = packetIdCounter;
        packets[packetId] = Packet({
            creator: msg.sender,
            totalAmount: msg.value,
            totalCount: count,
            remaining: count,
            isRandom: isRandom,
            isClaimedAll: false,
            createTime: block.timestamp
        });
        
        // 记录用户创建的红包
        userCreatedPackets[msg.sender].push(packetId);
        
        // 增加红包ID计数器
        packetIdCounter++;
    }
    
    /**
     * @dev 领取红包
     * @param packetId 要领取的红包ID
     */
    function claimRedPacket(uint256 packetId) external {
        // 获取红包信息
        Packet storage packet = packets[packetId];
        
        // 验证红包状态
        require(packet.creator != address(0), unicode"红包不存在");
        require(packet.remaining > 0, unicode"红包已领完");
        require(!packet.isClaimedAll, unicode"红包已领完");
        require(msg.sender != packet.creator, unicode"不能领取自己的红包");
        
        // 检查是否已经领取过这个红包
        for (uint i = 0; i < claimRecords[packetId].length; i++) {
            require(claimRecords[packetId][i].claimer != msg.sender, unicode"已经领取过这个红包");
        }
        
        // 计算领取金额
        uint256 claimAmount;
        if (packet.isRandom) {
            // 随机分配模式
            if (packet.remaining == 1) {
                // 如果是最后一个红包，领取所有剩余金额
                claimAmount = packet.totalAmount;
            } else {
                // 随机分配，确保每个红包至少有最小金额
                uint256 minAmount = packet.totalAmount / (packet.totalCount * 10);
                uint256 maxAmount = packet.totalAmount - minAmount * (packet.remaining - 1);
                claimAmount = minAmount + uint256(keccak256(abi.encodePacked(block.timestamp, msg.sender, packetId))) % (maxAmount - minAmount + 1);
            }
        } else {
            // 平均分配模式
            claimAmount = packet.totalAmount / packet.totalCount;
        }
        
        // 更新红包状态
        packet.remaining--;
        packet.totalAmount -= claimAmount;
        
        // 检查是否已全部领取
        if (packet.remaining == 0) {
            packet.isClaimedAll = true;
        }
        
        // 记录领取信息
        claimRecords[packetId].push(ClaimRecord({
            claimer: msg.sender,
            amount: claimAmount,
            claimTime: block.timestamp
        }));
        
        // 转账给领取者
        (bool success, ) = payable(msg.sender).call{value: claimAmount}("");
        require(success, unicode"转账失败");
    }
    
    /**
     * @dev 获取用户创建的红包数量
     * @param user 用户地址
     * @return 用户创建的红包数量
     */
    function getUserCreatedPacketsCount(address user) external view returns (uint256) {
        return userCreatedPackets[user].length;
    }
    
    /**
     * @dev 获取红包的领取记录数量
     * @param packetId 红包ID
     * @return 领取记录数量
     */
    function getClaimRecordsCount(uint256 packetId) external view returns (uint256) {
        return claimRecords[packetId].length;
    }
    
    /**
     * @dev 获取指定红包的指定领取记录
     * @param packetId 红包ID
     * @param index 记录索引
     * @return 领取者地址、领取金额、领取时间
     */
    function getClaimRecord(uint256 packetId, uint256 index) external view returns (address, uint256, uint256) {
        require(index < claimRecords[packetId].length, unicode"记录不存在");
        ClaimRecord storage record = claimRecords[packetId][index];
        return (record.claimer, record.amount, record.claimTime);
    }
}
