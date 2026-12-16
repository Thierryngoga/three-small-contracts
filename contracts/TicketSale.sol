// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

contract TicketSale {
    uint256 public constant PRICE = 0.01 ether;
    uint256 public constant MAX_TICKETS = 3;
    uint256 public sold;
    mapping(address => uint256) public ticketsOf;

    error SoldOut();
    error WrongAmount(uint256 expected, uint256 received);
    event TicketPurchased(address indexed buyer, uint256 ticketNumber, uint256 price);

    function buy() external payable {
        if (sold >= MAX_TICKETS) revert SoldOut();
        if (msg.value != PRICE) revert WrongAmount(PRICE, msg.value);
        sold++;
        ticketsOf[msg.sender]++;
        emit TicketPurchased(msg.sender, sold, msg.value);
    }
}
