PYTHON ?= python3
OPENCODE ?= $(HOME)/.local/share/itmo-practice3/bin/opencode
export OPENCODE

.PHONY: test setup run demo
test:
	$(MAKE) -C demo_b test
	$(PYTHON) -m unittest discover -s tests -v
setup:
	ollama create itmo-practice3 -f Modelfile
run:
	$(PYTHON) scripts/run.py
demo:
	$(PYTHON) scripts/run.py --demo "$(PROMPT)"
