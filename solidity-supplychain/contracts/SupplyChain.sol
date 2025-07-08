// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Import all building blocks
import "./storage/Roles.sol";
import "./storage/Products.sol";
import "./interfaces/IFarm.sol";
import "./interfaces/ICollectionPoint.sol";
import "./interfaces/IWarehouse.sol";
import "./interfaces/IProcessingUnit.sol";
import "./interfaces/IRetailer.sol";

/**
 * @title SupplyChain
 * @dev This is the main contract that orchestrates the entire supply chain.
 * It is the ONLY contract that should be deployed.
 */
contract SupplyChain is
    Roles,
    Products,
    IFarm,
    ICollectionPoint,
    IWarehouse,
    IProcessingUnit,
    IRetailer
{
    // --- Constructor ---
    constructor() {
        owner = msg.sender;
        // The contract deployer is automatically the first Admin.
        _grantInitialAdmin(msg.sender);
    }

    // --- Internal Role Granting Helpers ---
    function _grantRole(address _actor, Role _role) internal {
        require(!isRegistered[_actor], "Address is already registered with a role.");
        roles[_actor] = _role;
        isRegistered[_actor] = true;
        emit RoleGranted(_actor, _role);
    }
    
    function _grantInitialAdmin(address _adminAddress) internal {
        roles[_adminAddress] = Role.ADMIN;
        isRegistered[_adminAddress] = true;
        emit RoleGranted(_adminAddress, Role.ADMIN);
    }

    // --- Role Management ---
    function addAdmin(address _newAdmin) public onlyOwner {
        require(!isRegistered[_newAdmin], "Address is already registered.");
        roles[_newAdmin] = Role.ADMIN;
        isRegistered[_newAdmin] = true;
        emit RoleGranted(_newAdmin, Role.ADMIN);
    }
    
    function addFarm(address _farmAddress) public onlyAdmin {
        _grantRole(_farmAddress, Role.FARM);
    }

    function claimCollectionPointRole() public { _grantRole(msg.sender, Role.COLLECTION_POINT); }
    function claimWarehouseRole() public { _grantRole(msg.sender, Role.WAREHOUSE); }
    function claimProcessingUnitRole() public { _grantRole(msg.sender, Role.PROCESSING_UNIT); }
    function claimRetailerRole() public { _grantRole(msg.sender, Role.RETAILER); }


    // --- Core Product Functions ---

    function createProduct(string memory _name, uint256 _quantity, string memory _unit) public override onlyRole(Role.FARM) {
        uint256 id = productCounter;
        products[id] = Product(id, 0, _name, _quantity, _unit, State.AT_FARM, msg.sender, address(0), new HistoryEvent[](0));
        _addHistory(id, "Harvested");
        emit ProductCreated(id, 0, _name, _quantity);
        productCounter++;
    }

    function splitAndShip(uint256 _sourceProductId, uint256 _quantity, address _destination) public override(IFarm, ICollectionPoint, IWarehouse, IProcessingUnit) {
        Product storage sourceProduct = products[_sourceProductId];
        require(sourceProduct.currentOwner == msg.sender, "Caller is not owner of source product.");
        require(sourceProduct.quantity >= _quantity, "Insufficient quantity in source product.");
        require(sourceProduct.currentState != State.IN_TRANSIT, "Cannot ship product already in transit.");

        sourceProduct.quantity -= _quantity;
        
        uint256 newId = productCounter;
        products[newId] = Product(newId, _sourceProductId, sourceProduct.name, _quantity, sourceProduct.unit, State.IN_TRANSIT, msg.sender, _destination, new HistoryEvent[](0));
        
        _addHistory(newId, string.concat("Split from Product #", uint2str(_sourceProductId)));
        _addHistory(_sourceProductId, string.concat("Split ", uint2str(_quantity), " ", sourceProduct.unit, " into new Product #", uint2str(newId)));

        emit ProductCreated(newId, _sourceProductId, sourceProduct.name, _quantity);
        emit ProductShipped(newId, _destination);
        productCounter++;
    }

    function receiveProduct(uint256 _productId) public override(ICollectionPoint, IWarehouse, IProcessingUnit, IRetailer) {
        Product storage p = products[_productId];
        require(p.destinationAddress == msg.sender, "Caller is not the destination.");
        require(p.currentState == State.IN_TRANSIT, "Product not in transit.");

        p.currentOwner = msg.sender;
        p.destinationAddress = address(0);

        Role receiverRole = roles[msg.sender];
        if (receiverRole == Role.COLLECTION_POINT) p.currentState = State.AT_COLLECTION_POINT;
        else if (receiverRole == Role.WAREHOUSE) p.currentState = State.AT_WAREHOUSE;
        else if (receiverRole == Role.PROCESSING_UNIT) p.currentState = State.AT_PROCESSING_UNIT;
        else if (receiverRole == Role.RETAILER) p.currentState = State.AT_RETAILER;
        else revert("Invalid receiver role.");
        
        _addHistory(_productId, "Received by new owner");
        emit ProductReceived(_productId, msg.sender);
        emit ProductStateChanged(_productId, p.currentState);
    }
    
    // --- Helper Functions ---
    function _addHistory(uint256 _productId, string memory _details) internal {
        products[_productId].history.push(HistoryEvent(msg.sender, roles[msg.sender], block.timestamp, _details));
    }

    function uint2str(uint256 _i) internal pure returns (string memory) {
        if (_i == 0) return "0";
        uint j = _i;
        uint len;
        while (j != 0) { len++; j /= 10; }
        bytes memory bstr = new bytes(len);
        uint k = len;
        while (_i != 0) { k = k-1; uint8 temp = (48 + uint8(_i - _i / 10 * 10)); bstr[k] = bytes1(temp); _i /= 10; }
        return string(bstr);
    }

    // --- View Functions ---
    function getProduct(uint256 _productId) external view returns (Product memory) {
        return products[_productId];
    }
}