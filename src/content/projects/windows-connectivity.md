---
title: "Windows USB 网络连接"
summary: "让采集设备通过一根 USB 线接入 Windows，并保留原有的维护通道。"
category: connectivity
order: 7
role: "独立设计与实现"
languages: ["Rust（桥接服务）", "PowerShell（安装与诊断）"]
technologies: ["Rust", "USB ECM", "WinUSB", "Wintun", "NSIS"]
pipeline: ["Windows 网络", "虚拟网卡", "桥接服务", "USB", "采集设备"]
withheld: ["具体设备的适配", "异常与重连策略", "内部测试数据"]
---

## 项目背景

设备已经有标准的 USB 网络接口，但 Windows 需要配套的连接方案，而且不能影响同一根线上的维护通道。

## 我负责什么

Windows 端的连接方案、协议桥接服务、安装程序和诊断工具。

## 整体思路

尽量使用系统自带和已签名的公开组件，把自己写的部分放在用户态，不再分发自研内核驱动。桥接服务负责在 IP 包和以太网帧之间转换，设备拔出后自动等待重连。

<div data-figure="overview"></div>

## 结果

[桌面应用](../desktop/)可以通过 USB 访问设备的预览与控制服务。实机性能与兼容性单独验收。
