-include .env

.PHONY: all build test fmt clean upload deploy invoke bindings \
        frontend-install frontend-dev frontend-build \
        setup setup-testnet fund-accounts

# ─── Contract ────────────────────────────────────────────────────────────────

all: test

build:
	$(MAKE) -C contracts/supacoop build

test: build
	$(MAKE) -C contracts/supacoop test

debug:
	$(MAKE) -C contracts/supacoop debug

fmt:
	$(MAKE) -C contracts/supacoop fmt

clean:
	cargo clean
	rm -rf frontend/.next

upload: build
	$(MAKE) -C contracts/supacoop upload

deploy: upload
	$(MAKE) -C contracts/supacoop deploy

# Invoke any contract function: make invoke FN=coop_status ARGS="--coop_id 0"
invoke:
	$(MAKE) -C contracts/supacoop invoke FN=$(FN) ARGS=$(ARGS)

# Generate TypeScript bindings from deployed contract
bindings:
	$(MAKE) -C contracts/supacoop bindings

# ─── Frontend ─────────────────────────────────────────────────────────────────

frontend-install:
	cd frontend && npm install

frontend-dev:
	cd frontend && npm run dev

frontend-build:
	cd frontend && npm run build

frontend-lint:
	cd frontend && npm run lint

# ─── Testnet Setup ────────────────────────────────────────────────────────────

# Full first-time setup: generate test identities, fund them, install frontend deps
setup: setup-testnet frontend-install
	@echo ""
	@echo "Setup complete. Next steps:"
	@echo "  1. Copy .env.example to .env and fill in values"
	@echo "  2. make deploy"
	@echo "  3. make bindings"
	@echo "  4. make frontend-dev"

setup-testnet:
	@echo "Generating testnet identities..."
	stellar keys generate --overwrite admin --network testnet
	stellar keys generate --overwrite buyer --network testnet
	stellar keys generate --overwrite farmer1 --network testnet
	stellar keys generate --overwrite farmer2 --network testnet
	@echo "Funding accounts via Friendbot..."
	stellar keys fund admin --network testnet
	stellar keys fund buyer --network testnet
	stellar keys fund farmer1 --network testnet
	stellar keys fund farmer2 --network testnet
	@echo "Testnet identities ready."
	@stellar keys ls

fund-accounts:
	stellar keys fund admin --network testnet
	stellar keys fund buyer --network testnet
	stellar keys fund farmer1 --network testnet
	stellar keys fund farmer2 --network testnet
