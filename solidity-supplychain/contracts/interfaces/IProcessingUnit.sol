// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IProcessingUnit {
    function receiveProduct(uint256 _productId) external;
    function splitAndShip(uint256 _sourceProductId, uint256 _quantity, address _destination) external;
    // Add any specific processing functions here if needed, e.g., process()
}