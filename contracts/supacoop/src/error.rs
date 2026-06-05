use soroban_sdk::contracterror;

#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq)]
pub enum ContractError {
    CoopNotFound = 1,
    NotMember = 2,
    NotAdmin = 3,
    BatchNotFinalized = 4,
    AlreadyClaimed = 5,
    BatchAlreadyFinal = 6,
    InsufficientPool = 7,
    ClaimNotFound = 8,
    AlreadyMember = 9,
    ClaimAlreadyPaid = 10,
    BatchNotFound = 11,
}
