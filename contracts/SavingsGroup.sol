// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

contract SavingsGroup {
    address public immutable owner;
    mapping(address => bool) public isMember;
    mapping(address => uint256) private balances;

    error NotOwner();
    error NotMember();
    error InvalidMember();
    error ZeroDeposit();
    event MemberAdded(address indexed member);
    event Deposited(address indexed member, uint256 amount);

    constructor() { owner = msg.sender; }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    function addMember(address member) external onlyOwner {
        if (member == address(0) || isMember[member]) revert InvalidMember();
        isMember[member] = true;
        emit MemberAdded(member);
    }

    function deposit() external payable {
        if (!isMember[msg.sender]) revert NotMember();
        if (msg.value == 0) revert ZeroDeposit();
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function balanceOf(address member) external view returns (uint256) {
        return balances[member];
    }
}
