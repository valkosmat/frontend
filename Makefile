.PHONY: dev up start

dev:
	docker run -d --rm -v $(PWD):/app -w /app -p 5173:5173 node:20 npm run dev -- --host 0.0.0.0

up: dev

start: dev
