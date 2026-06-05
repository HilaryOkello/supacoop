#![cfg(test)]

use soroban_sdk::{testutils::Address as _, token, Address, Env, String};

use crate::{SupaCoop, SupaCoopClient};

fn create_token<'a>(env: &Env, admin: &Address) -> (Address, token::StellarAssetClient<'a>) {
    let contract = env.register_stellar_asset_contract_v2(admin.clone());
    (
        contract.address(),
        token::StellarAssetClient::new(env, &contract.address()),
    )
}

struct Setup<'a> {
    env: Env,
    client: SupaCoopClient<'a>,
    admin: Address,
    buyer: Address,
    farmer1: Address,
    farmer2: Address,
    token: Address,
    #[allow(dead_code)]
    token_admin: token::StellarAssetClient<'a>,
}

fn setup<'a>() -> Setup<'a> {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let buyer = Address::generate(&env);
    let farmer1 = Address::generate(&env);
    let farmer2 = Address::generate(&env);
    let token_issuer = Address::generate(&env);

    let (token, token_admin) = create_token(&env, &token_issuer);

    let contract_id = env.register(SupaCoop, ());
    let client = SupaCoopClient::new(&env, &contract_id);

    // Mint USDC to buyer
    token_admin.mint(&buyer, &10_000_000_000); // 1000 USDC

    Setup { env, client, admin, buyer, farmer1, farmer2, token, token_admin }
}

// Helper function for Insurance Pool tests.
fn setup_coop_with_pool<'a>(s: &'a Setup<'a>) -> u32 {
    let coop_id = s.client.create_coop(
        &String::from_str(&s.env, "Coffee Co-op"),
        &s.admin,
        &s.token,
        &1000, // 10% insurance
    );
    s.client.join_coop(&coop_id, &s.farmer1);
    s.client.join_coop(&coop_id, &s.farmer2);

    // Deposit 1000 USDC
    let batch_id = s.client.deposit_payout(&coop_id, &s.buyer, &10_000_000_000);
    s.client.register_delivery(&coop_id, &batch_id, &s.farmer1, &500);
    s.client.register_delivery(&coop_id, &batch_id, &s.farmer2, &500);
    s.client.finalize_batch(&coop_id, &batch_id);
    // Pool should now hold 10% of 10_000_000_000 = 1_000_000_000 stroop (100 USDC)

    s.client.claim(&coop_id, &batch_id, &s.farmer1);
    s.client.claim(&coop_id, &batch_id, &s.farmer2);

    coop_id
}

#[test]
fn test_create_coop() {
    let s = setup();
    let coop_id = s.client.create_coop(
        &String::from_str(&s.env, "Maize Co-op"),
        &s.admin,
        &s.token,
        &500,
    );
    assert_eq!(coop_id, 0);

    // Second coop gets next ID
    let coop_id2 = s.client.create_coop(
        &String::from_str(&s.env, "Rice Co-op"),
        &s.admin,
        &s.token,
        &1000,
    );
    assert_eq!(coop_id2, 1);
}

#[test]
fn test_join_coop() {
    let s = setup();
    let coop_id = s.client.create_coop(
        &String::from_str(&s.env, "Maize Co-op"),
        &s.admin,
        &s.token,
        &500,
    );

    s.client.join_coop(&coop_id, &s.farmer1);
    s.client.join_coop(&coop_id, &s.farmer2);

    // Double join should fail
    let err = s.client.try_join_coop(&coop_id, &s.farmer1);
    assert!(err.is_err());
}

#[test]
fn test_full_payout_flow() {
    let s = setup();

    let coop_id = s.client.create_coop(
        &String::from_str(&s.env, "Maize Co-op"),
        &s.admin,
        &s.token,
        &500, // 5%
    );
    s.client.join_coop(&coop_id, &s.farmer1);
    s.client.join_coop(&coop_id, &s.farmer2);

    // Buyer deposits 1000 USDC
    let batch_id = s.client.deposit_payout(&coop_id, &s.buyer, &10_000_000_000);

    // Admin registers deliveries: farmer1=600, farmer2=400
    s.client.register_delivery(&coop_id, &batch_id, &s.farmer1, &600);
    s.client.register_delivery(&coop_id, &batch_id, &s.farmer2, &400);

    // Finalize: 5% → pool, rest split 60/40
    s.client.finalize_batch(&coop_id, &batch_id);

    // Farmers claim
    s.client.claim(&coop_id, &batch_id, &s.farmer1);
    s.client.claim(&coop_id, &batch_id, &s.farmer2);

    let token_client = token::Client::new(&s.env, &s.token);

    // insurance = 500 USDC, distributable = 9_500_000_000
    // farmer1 = 9_500_000_000 * 600 / 1000 = 5_700_000_000
    // farmer2 = 9_500_000_000 * 400 / 1000 = 3_800_000_000
    assert_eq!(token_client.balance(&s.farmer1), 5_700_000_000);
    assert_eq!(token_client.balance(&s.farmer2), 3_800_000_000);
}

#[test]
fn test_double_claim_rejected() {
    let s = setup();

    let coop_id = s.client.create_coop(
        &String::from_str(&s.env, "Maize Co-op"),
        &s.admin,
        &s.token,
        &0,
    );
    s.client.join_coop(&coop_id, &s.farmer1);

    let batch_id = s.client.deposit_payout(&coop_id, &s.buyer, &1_000_000_000);
    s.client.register_delivery(&coop_id, &batch_id, &s.farmer1, &100);
    s.client.finalize_batch(&coop_id, &batch_id);

    s.client.claim(&coop_id, &batch_id, &s.farmer1);

    let err = s.client.try_claim(&coop_id, &batch_id, &s.farmer1);
    assert!(err.is_err());
}

#[test]
fn test_claim_before_finalize_rejected() {
    let s = setup();

    let coop_id = s.client.create_coop(
        &String::from_str(&s.env, "Maize Co-op"),
        &s.admin,
        &s.token,
        &0,
    );
    s.client.join_coop(&coop_id, &s.farmer1);

    let batch_id = s.client.deposit_payout(&coop_id, &s.buyer, &1_000_000_000);
    s.client.register_delivery(&coop_id, &batch_id, &s.farmer1, &100);

    // Not finalized yet
    let err = s.client.try_claim(&coop_id, &batch_id, &s.farmer1);
    assert!(err.is_err());
}

#[test]
fn test_get_members() {
    let s = setup();
    let coop_id = s.client.create_coop(
        &String::from_str(&s.env, "Maize Co-op"),
        &s.admin,
        &s.token,
        &500,
    );
    // Founder auto-added on create
    let members = s.client.get_members(&coop_id);
    assert_eq!(members.len(), 1);

    s.client.join_coop(&coop_id, &s.farmer1);
    s.client.join_coop(&coop_id, &s.farmer2);

    let members = s.client.get_members(&coop_id);
    assert_eq!(members.len(), 3);
    assert!(members.contains(&s.farmer1));
    assert!(members.contains(&s.farmer2));
}

#[test]
fn test_get_members_nonexistent_coop() {
    let s = setup();
    let err = s.client.try_get_members(&99);
    assert!(err.is_err());
}

// Insurance tests
#[test]
fn test_pool_balance_after_finalize() {
    let s = setup();
    let coop_id = setup_coop_with_pool(&s);
    // 10% of 10_000_000_000 = 1_000_000_000
    assert_eq!(s.client.pool_balance(&coop_id), 1_000_000_000);
}
 
#[test]
fn test_file_and_approve_claim_happy_path() {
    let s = setup();
    let coop_id = setup_coop_with_pool(&s);
 
    // farmer1 files a claim for 50 USDC (500_000_000 stroops)
    let claim_amount: i128 = 500_000_000;
    let claim_id = s.client.file_claim(
        &coop_id,
        &s.farmer1,
        &claim_amount,
        &String::from_str(&s.env, "Hailstorm destroyed crop"),
    );
    assert_eq!(claim_id, 0);
 
    // Record farmer1 balance before payout
    let token_client = token::Client::new(&s.env, &s.token);
    let balance_before = token_client.balance(&s.farmer1);
 
    // Admin approves
    s.client.approve_claim(&coop_id, &claim_id);
 
    // farmer1 received the insurance payout
    assert_eq!(
        token_client.balance(&s.farmer1),
        balance_before + claim_amount
    );
 
    // Pool reduced by claim amount
    assert_eq!(
        s.client.pool_balance(&coop_id),
        1_000_000_000 - claim_amount
    );
}
 
#[test]
fn test_file_claim_increments_ids() {
    let s = setup();
    let coop_id = setup_coop_with_pool(&s);
 
    let id0 = s.client.file_claim(
        &coop_id,
        &s.farmer1,
        &100_000_000,
        &String::from_str(&s.env, "Drought"),
    );
    let id1 = s.client.file_claim(
        &coop_id,
        &s.farmer2,
        &200_000_000,
        &String::from_str(&s.env, "Flooding"),
    );
    assert_eq!(id0, 0);
    assert_eq!(id1, 1);
}
 
#[test]
fn test_approve_claim_insufficient_pool() {
    let s = setup();
    let coop_id = setup_coop_with_pool(&s);
 
    // File a claim larger than the pool (pool = 1_000_000_000)
    let claim_id = s.client.file_claim(
        &coop_id,
        &s.farmer1,
        &2_000_000_000, // 200 USDC — exceeds 100 USDC pool
        &String::from_str(&s.env, "Total crop loss"),
    );
 
    let err = s.client.try_approve_claim(&coop_id, &claim_id);
    assert!(err.is_err());
 
    // Pool must be untouched
    assert_eq!(s.client.pool_balance(&coop_id), 1_000_000_000);
}
 
#[test]
fn test_double_approve_rejected() {
    let s = setup();
    let coop_id = setup_coop_with_pool(&s);
 
    let claim_id = s.client.file_claim(
        &coop_id,
        &s.farmer1,
        &100_000_000,
        &String::from_str(&s.env, "Pest damage"),
    );
 
    s.client.approve_claim(&coop_id, &claim_id);
 
    // Second approval on same claim must fail
    let err = s.client.try_approve_claim(&coop_id, &claim_id);
    assert!(err.is_err());
}
 
#[test]
fn test_file_claim_non_member_rejected() {
    let s = setup();
    let coop_id = setup_coop_with_pool(&s);
 
    // outsider is not a member of this coop
    let outsider = Address::generate(&s.env);
    let err = s.client.try_file_claim(
        &coop_id,
        &outsider,
        &100_000_000,
        &String::from_str(&s.env, "Not a member"),
    );
    assert!(err.is_err());
}
 
#[test]
fn test_approve_nonexistent_claim_rejected() {
    let s = setup();
    let coop_id = setup_coop_with_pool(&s);
 
    // claim_id 99 was never filed
    let err = s.client.try_approve_claim(&coop_id, &99);
    assert!(err.is_err());
}
 
// View tests
 
#[test]
fn test_coop_status() {
    let s = setup();
    let coop_id = s.client.create_coop(
        &String::from_str(&s.env, "Tea Co-op"),
        &s.admin,
        &s.token,
        &250,
    );
    let status = s.client.coop_status(&coop_id);
    assert_eq!(status.insurance_bps, 250);
    assert_eq!(status.active, true);
    assert_eq!(status.admin, s.admin);
}
 
#[test]
fn test_coop_status_not_found() {
    let s = setup();
    let err = s.client.try_coop_status(&99);
    assert!(err.is_err());
}
 
#[test]
fn test_member_shares_before_finalize_errors() {
    let s = setup();
    let coop_id = s.client.create_coop(
        &String::from_str(&s.env, "Maize Co-op"),
        &s.admin,
        &s.token,
        &0,
    );
    s.client.join_coop(&coop_id, &s.farmer1);
    let batch_id = s.client.deposit_payout(&coop_id, &s.buyer, &1_000_000_000);
    s.client.register_delivery(&coop_id, &batch_id, &s.farmer1, &100);

    // Before finalize: must error — value is not yet a USDC amount
    let err = s.client.try_member_shares(&coop_id, &batch_id, &s.farmer1);
    assert!(err.is_err());

    // After finalize: returns USDC share
    s.client.finalize_batch(&coop_id, &batch_id);
    let shares = s.client.member_shares(&coop_id, &batch_id, &s.farmer1);
    assert_eq!(shares, 1_000_000_000); // 100% of pool, 0 bps insurance
}
