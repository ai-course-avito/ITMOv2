.PHONY: install test setup run demo

install:
	@$(MAKE) -s -C lab install

test:
	@$(MAKE) -s -C lab test
	@$(MAKE) -s -C homework test

setup run demo:
	@$(MAKE) -C homework $@ PROMPT="$(PROMPT)"
