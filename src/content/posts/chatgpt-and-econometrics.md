---
title: "What ChatGPT and econometrics have in common"
description: "A language model and a regression look like opposites. Both learn from data and both work with probability. They differ on one thing that matters a lot: cause and effect."
date: 2024-10-31
tags: ["ai"]
archive: true
note: "Written in 2024, in the first months of my MBA. I shortened it and rewrote it in plainer words in December 2026."
cover: /src/assets/uploads/posts/chatgpt-and-econometrics.webp
coverAlt: "Illustration linking language models and econometric charts"
---

ChatGPT and econometrics seem to have nothing to do with each other. One is a chatbot. The other is statistics for economists: you take data about companies, markets or people, and try to find out what causes what.

When I looked closer, I saw the same ideas in both. I also saw one big difference.

## Both start from data

ChatGPT knows nothing except what was in its training text. An econometric model knows nothing except what is in the dataset. In both cases the model can only be as good as its data, and both go from a sample to a general pattern.

## Both use many variables

In a regression, you look at several variables together, so that you can separate their effects. Does the price explain sales, or is it the season?

ChatGPT does something similar on a much larger scale. Its model, the Transformer, looks at all the words in a text together and weighs how they relate to each other. The scale is very different: a regression has a handful of variables that you choose yourself, and a language model has billions of parameters that nobody chose by hand.

## Both work with probability

ChatGPT writes by predicting the next word. For each position it has a list of possible words, each with a probability.

Econometrics also thinks in probabilities. A common method in both fields is maximum likelihood: you choose the model settings under which the data you observed is most probable. A logit model is estimated this way. A language model is trained on the same principle.

## Both have to avoid overfitting

A model can learn its data too well. It then describes the sample perfectly and fails on anything new. Both fields use the same kind of fix, called regularisation, which punishes a model for being more complicated than it needs to be. In econometrics this is ridge and lasso regression. Language models have their own versions of it.

## The big difference: cause and effect

This is where they go separate ways.

Econometrics is about causes. It is not enough to see that two things move together. You want to know whether one causes the other, and a large part of the field is about how to tell the difference.

ChatGPT only learns which words go together. It can write a sentence with "because" in it, and the sentence will sound logical, because it has seen many sentences like that. It has not worked out the cause.

A regression can be wrong about a cause too. But you can see its assumptions and test them. With ChatGPT you cannot.

## What I took from this

Econometrics teaches you to be slow to believe a pattern, and that is useful with ChatGPT too. When it gives me an explanation, I ask the econometrics question: is this a cause, or do these things only appear together?

ChatGPT is good for reading and writing faster. To know why something happened, you still need the data.
