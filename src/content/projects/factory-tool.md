---
title: "出厂与返修工具"
summary: "把设备出厂配置和返修维护整理成逐步执行、逐步确认的流程。"
category: factory
order: 11
role: "独立设计与实现"
languages: ["JavaScript（Electron 与 Vue）", "Python（设备维护脚本）"]
technologies: ["Electron", "Vue 3", "Node.js", "electron-builder"]
pipeline: ["连接设备", "执行配置", "读回确认", "保存记录"]
withheld: ["设备身份的写入", "凭据的处理", "出厂配置的内容", "写入失败后的恢复"]
---

## 项目背景

出厂和返修由许多前后关联的步骤组成。中途断开时，设备和平台可能留下不一致的状态，操作员也不清楚能不能重来。

## 我负责什么

工具的整体设计、操作流程、设备维护功能和 Windows、Linux、macOS 的打包。

## 整体思路

写入不等于成功，每一步都读回来确认。结果分为成功、失败和暂时无法确认三种，最后一种不会当作成功处理。

<div data-figure="overview"></div>

## 结果

工具用于新机出厂和现场返修，与[设备管理平台](../device-cloud/)配合使用。
