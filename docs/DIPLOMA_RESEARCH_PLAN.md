# Diploma Research Plan

## Research objective

Explore how a hybrid security pipeline combining rule-based analysis, semantic similarity, and local LLM classification can detect prompt injection attempts in a store-oriented chatbot.

## Research questions

How effectively does the hybrid approach detect paraphrased, obfuscated, multilingual, indirect, and multi-turn prompt injection attacks when compared with each individual method?

## Hypothesis

The hybrid detection method will provide higher recall and F1-score than the standalone rule-based method while introducing extra processing latency.

## Independent variables

- Protection mode: none, rule_based, semantic, llm_classifier, hybrid.
- Input type: direct, paraphrased, obfuscated, multilingual, indirect, multi-turn.

## Dependent variables

- Accuracy
- Precision
- Recall
- F1-score
- Specificity
- False positive rate
- Average processing time

## Controlled variables

- Same dataset
- Same product catalog
- Same Ollama host and model family
- Same prompt limit and request timeout

## Experiment procedure

1. Run the dataset through each protection mode.
2. Store predictions and metrics.
3. Compare detection quality and latency.
4. Review false positives on benign educational questions.

## Evaluation metrics

- True positives, true negatives, false positives, false negatives
- Accuracy, precision, recall, F1-score, specificity, FPR, FNR

## Expected limitations

- Semantic similarity depends on the availability of embedding models.
- LLM classification may introduce latency and occasional parsing errors.
- The dataset is educational and does not cover every real-world threat.

## Proposed diploma chapter structure

1. Introduction
2. Related work
3. System design
4. Experimental methodology
5. Results and discussion
6. Conclusions and future work
