.PHONY: help dev build preview test web-test go-test plugin-test validate stats versions check fmt clean

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

dev: ## Run the tour locally with hot reload
	cd web && npm run dev

build: ## Build the static tour into web/dist
	cd web && npm run build

preview: ## Serve the last build
	cd web && npm run preview

test: web-test go-test plugin-test ## Run every test

web-test: ## Run the web unit tests
	cd web && npm test

go-test: ## Run the tourctl tests
	go test ./...

plugin-test: ## Run the reference plugin tests
	cd examples/demo-plugin && go test ./...

validate: ## Validate every content step with tourctl
	go run ./cmd/tourctl validate -content content

stats: ## Measure steps, minutes, words, directives and commands
	go run ./cmd/tourctl stats -content content

versions: ## Compare pinned pvtr and SDK versions with GitHub releases
	go run ./cmd/tourctl versions -content content

check: validate test build ## What CI runs

fmt: ## Format Go and the web sources
	gofmt -w cmd internal examples/demo-plugin
	cd web && npm run format

clean: ## Remove build output
	rm -rf web/dist web/coverage bin examples/demo-plugin/demo examples/demo-plugin/evaluation_results
