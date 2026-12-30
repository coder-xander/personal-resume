---
title: "板卡刷写工具"
summary: "把固件准备、刷写和开机确认变成操作员可以一步步跟随的流程。"
category: factory
order: 10
role: "独立设计与实现"
languages: ["JavaScript（Electron 与 Vue）", "Shell（构建脚本）"]
technologies: ["Electron", "Vue 3", "SerialPort"]
pipeline: ["检查固件", "刷写", "重启", "确认开机"]
withheld: ["刷写的分区布局", "测量的通信方式", "判定条件"]
---

## 项目背景

板卡初次使用前要刷入固件，并确认能够正常开机。只提供一条命令不够，操作员需要知道现在到了哪一步、失败在哪里。

## 我负责什么

桌面工具的界面、刷写流程、串口测量和跨平台打包。

## 整体思路

每一步都有自己的状态和日志，前一步没有成功就不会继续。界面只负责展示，刷写和测量在后台分别管理，互不覆盖结果。

<div data-figure="overview"></div>

## 结果

刷写完成的板卡进入后续的[设备配置](../factory-tool/)和[测试](../factory-test/)。
