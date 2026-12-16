// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

contract ProduceLog {
    struct Delivery {
        address farmer;
        uint256 kg;
        string grade;
        uint256 timestamp;
    }

    address public immutable owner;
    mapping(address => bool) public approvedCollectors;
    Delivery[] public deliveries;

    error NotOwner();
    error NotCollector();
    error InvalidDelivery();
    event CollectorApproved(address indexed collector);
    event DeliveryLogged(address indexed farmer, address indexed collector,
        uint256 kg, string grade, uint256 timestamp);

    constructor() { owner = msg.sender; }

    function approveCollector(address collector) external {
        if (msg.sender != owner) revert NotOwner();
        if (collector == address(0)) revert InvalidDelivery();
        approvedCollectors[collector] = true;
        emit CollectorApproved(collector);
    }

    function addDelivery(address farmer, uint256 kg, string calldata grade) external {
        if (!approvedCollectors[msg.sender]) revert NotCollector();
        if (farmer == address(0) || kg == 0 || bytes(grade).length == 0)
            revert InvalidDelivery();
        deliveries.push(Delivery(farmer, kg, grade, block.timestamp));
        emit DeliveryLogged(farmer, msg.sender, kg, grade, block.timestamp);
    }

    function deliveryCount() external view returns (uint256) {
        return deliveries.length;
    }
}
