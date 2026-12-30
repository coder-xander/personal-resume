---
title: "Ropedia Desktop"
summary: "把设备连接、实时监看、电脑录制和数据导出放进一个桌面应用。"
category: client
order: 9
role: "独立设计与实现"
featured: true
languages: ["Go（后台与桌面桥接）", "TypeScript（React 前端）"]
technologies: ["Go", "Wails", "React / TypeScript", "WebRTC", "MCAP / ROS 2"]
pipeline: ["连接设备", "实时监看", "电脑录制", "回放", "导出"]
withheld: ["多路数据的合并方法", "录制文件的校验", "与设备通信的细节"]
---

## 项目背景

现场人员需要在一个应用里完成连接、监看、录制和检查数据。USB、局域网、窗口切换和网络抖动都会影响使用。

## 我负责什么

Go 后台、桌面桥接、React 界面、数据录制与导出，以及 macOS、Windows 和 Linux 的打包。

## 整体思路

预览和录制走两条独立的通路，界面卡顿不影响保存。连接由后台维持，窗口最小化也不会断开。导出使用 MCAP 和 ROS 2 这类公开格式，方便数据进入已有的工具。

<div data-figure="overview"></div>

## 结果

应用面向现场操作和数据检查，支持三个桌面平台，各平台分别打包和验证。
