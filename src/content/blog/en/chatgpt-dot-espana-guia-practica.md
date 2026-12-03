---
title: "ChatGPT Dot arrives in Spain: how to get started and what to delegate"
description: "See which ChatGPT plans include Dot in Spain, how to check access, and how to set up a first read-only GitHub release follow-up without handing over publishing control."
pubDate: 2026-12-03
lastmod: 2026-12-03
author: "ArceApps"
keywords: ["ChatGPT Dot","ChatGPT Plus","Spain","GitHub","AI assistant"]
canonical: "https://arceapps.com/blog/chatgpt-dot-espana-guia-practica/"
heroImage: "/images/blog/chatgpt-dot-espana-guia-practica.webp"
tags: ["ChatGPT","AI Agents","GitHub","Automation"]
draft: false
reference_id: "chatgpt-dot-espana-guia-practica"
category: "ai-agents"
---

A merged pull request does not tell me whether anyone can use the change yet. I still have to check the deployment, open the page and verify that the version in production is the right one. It is a small job, but it comes back with every release. That is the kind of job I want ChatGPT Dot to take on: follow the release to the end without making me come back to the chat to ask about each step.

On ArceApps I have already compared [ChatGPT Dots, Claude Duet and Gemini Agent](/blog/claude-duet-chatgpt-dots-gemini-agent-comparison/) and written about [what MCP actually lets you do with ChatGPT Desktop and OpenCode](/blog/chatgpt-desktop-agent-orchestration/). This time the question is narrower: if you work from Spain and have access, what can you set up without running extra infrastructure or granting an agent every permission?

## What has arrived in Spain, and how to check your access

On **December 2, 2026**, OpenAI announced expanded access to Dot for ChatGPT Pro users in the European Economic Area, which includes Spain, as well as the United Kingdom and Switzerland. The [current access guide](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) lists **Pro and Plus** for users aged 18 or over in supported regions, including the EEA. An eligible Plus plan does not guarantee that the feature is already enabled on your account. Managed workspaces can also depend on the plan and admin controls. [OpenAI’s announcement](https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/) · [Release notes](https://help.openai.com/en/articles/6825453-chatgpt-release-notes).

To check, sign in with the right account and workspace (the personal one if you are on Plus) and open [chatgpt.com/dots](https://chatgpt.com/dots) in a desktop browser. You can also look for Dot in the ChatGPT app. What matters is whether it appears on **your account**. I would not choose a paid plan based on the contact channels in the announcement: phone messaging and Wallet have separate eligibility and regional requirements, so do not assume they are available in Spain.

## What I would use it for on an indie project

A regular conversation works well for understanding an error or comparing two solutions. I would give Dot a responsibility that survives the conversation. For example, check pending releases each morning, come back with links, and ask me for a decision only when it needs one. It can work with its cloud computer and the apps you choose to connect. The Activity view gives you a place to check its progress and see when it needs you. [Getting started with Dot](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot).

| Job | What I would ask for | What I would keep under my control |
|---|---|---|
| Release follow-up | The PR, checked version, test result, deployment status and a link to the evidence | Merging, rolling back or redeploying |
| Development journal | A verified milestone, who it affects and a draft with sources | Publishing, naming third parties or sharing private data |
| App review | Steps to reproduce a problem and a proposed fix I can verify | Approving the change and deciding whether to prioritize it |

I would start with release follow-up. It is a better first test than “help me with my projects”: I know exactly what done means and can spot a false positive.

## A first job that does not need write access

> Every weekday at 9:00 Madrid time, check pull requests and deployments for the repositories I specify. Distinguish open, merged and deployed. Check the test results for the exact commit, and look for independent production evidence, such as a published version or a URL you can verify. If you cannot verify something, say so. Report only relevant changes, with a link and the next step. Do not edit repositories, merge pull requests or publish anything.

Before scheduling it, I would ask for one run now. If it calls a pull request deployed simply because it is in main, I would tighten the criteria and try another case I already know. I would also decide what I want on quiet days: a short “no changes” or no message. A report that repeats the same list every day quickly stops being useful.

## When I would connect my computer

To read a public URL or follow a pull request in a connected app, I would start with the minimum access. I would connect my own computer only when the job actually depends on it, for instance to reproduce a problem in a local checkout or test a site that only opens on that machine. Access is optional and granted from the desktop app. The computer must be online and ChatGPT open while it is in use. Granting local access does not make every external app or session an integration. [Connect computers and apps](https://learn.chatgpt.com/docs/dots/computers-and-apps).

I would also distinguish two ways of following the work. Tasks that stay inside Dot appear in Activity. If Dot starts a separate **ChatGPT Work or Codex** task, you can open that task to check the work or give directions. Delegated work counts toward the plan’s usual limits. Having Dot included does not make a long Codex run quota-free. [Tasks and memory](https://learn.chatgpt.com/docs/dots/tasks-and-memory).

## The one-week test I would run

I would give Dot two repositories and one read-only responsibility for five days. Then I would ask three questions: **Did it catch something I would have missed? Did it separate what it could verify from what was still pending? Did I have to explain what “done” means fewer times?**

If it works, I would add an editorial job: bring me devlog ideas based on changes it can already substantiate. If it does not, I would narrow the sources or change the report format before connecting more apps. For a small project, the payoff is no longer having to reconcile five different statuses by hand. You do not have to start by delegating your next publication.

If you want to split responsibilities across several tools, the [comparison of Dot, Grok Bot, OpenBot, Hermes, and Orca](/blog/chatgpt-dot-vs-grok-bot-openbot-hermes-orca/) explains which workflow I would give each one.
