// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title Roles
 * @dev Manages user roles, registration status, and access control modifiers.
 * This contract is intended to be inherited and is not deployed directly.
 */
contract Roles {
    address public owner; // The contract deployer, the "super admin"

    // Defines all possible roles in the system.
    enum Role { 
        NONE, 
        ADMIN,
        FARM, 
        COLLECTION_POINT, 
        WAREHOUSE, 
        PROCESSING_UNIT, 
        RETAILER 
    }

    // --- State Variables ---
    mapping(address => Role) public roles;
    mapping(address => bool) public isRegistered;

    // --- Events ---
    event RoleGranted(address indexed actor, Role role);

    // --- Modifiers ---
    modifier onlyOwner() {
        require(msg.sender == owner, "Caller is not the owner");
        _;
    }
    
    modifier onlyAdmin() {
        require(roles[msg.sender] == Role.ADMIN, "Caller is not an Admin");
        _;
    }

    modifier onlyRole(Role _role) {
        require(roles[msg.sender] == _role, "Caller does not have the required role");
        _;
    }
}