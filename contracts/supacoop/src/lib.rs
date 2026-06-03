#![no_std]
use soroban_sdk::{contract, contractimpl, Env};

pub mod error;
pub mod storage;
pub mod types;

#[contract]
pub struct SupaCoop;

#[contractimpl]
impl SupaCoop {}

mod test;
