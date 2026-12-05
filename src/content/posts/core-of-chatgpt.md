---
title: "What ChatGPT actually does"
description: "ChatGPT writes well because it predicts the next word very well. It does not understand what it writes. A short explanation, and what that means for how I use it."
date: 2024-09-29
tags: ["ai"]
archive: true
note: "Written in 2024, in the first months of my MBA. I shortened it and rewrote it in plainer words in December 2026."
cover: /src/assets/uploads/posts/core-of-chatgpt.png
coverAlt: "Illustration of a neural network generating text"
---

ChatGPT can write emails, answer questions and keep up a long conversation. It is easy to believe that it thinks.

It does not. I wanted to understand what it does instead, so I wrote it down for myself.

## It learned from text

ChatGPT was trained on a very large amount of text: books, news, websites, conversations. From that text it did not learn what words mean. It learned which words usually come after which other words, in which context.

So it has no experience of the world. It has a very detailed map of how people write about the world.

## It predicts the next word

When you ask a question, ChatGPT looks at your text and works out which word is most likely to come next. Then it does the same for the word after that, and so on, until the answer is finished.

That is all. Each word is a choice based on probability. Nothing in the process checks whether the sentence is true.

## Attention

The model behind ChatGPT is called a Transformer. Its main idea is "attention". Older models read a sentence word by word, in order. A Transformer looks at all the words at once and gives each one a weight: how important is this word for the word I am writing now?

This is why ChatGPT can still use something you said ten sentences ago. The name is a little misleading, though. It is a calculation of weights, and has nothing to do with paying attention the way a person does.

## Why it sounds right when it is wrong

Because every word is the likely next word, the answer always reads well. The grammar is good and the tone is confident. But there is no chain of reasoning behind it. Text that explains why something happened looks, to the model, like any other text.

So ChatGPT can give a wrong answer in exactly the same confident voice as a right one. This happens more often with hard questions: long reasoning, abstract ideas, or anything that depends on facts it has not seen.

## How I use it

Knowing this changed how I use it. It is very good at language: drafts, summaries, rewriting, explaining something in simpler words. I use it for those every day.

For facts and for reasoning I check the answer myself, and I check more carefully when the answer sounds very sure.

The models will keep getting better. I still find it useful to remember that the fluent text comes from predicting words, and that a person has to decide whether it is true.
