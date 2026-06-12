import React, { useState, useEffect } from "react";
import {
  Card,
  Form,
  Input,
  InputNumber,
  Switch,
  Button,
  Space,
  Divider,
  message,
  Modal,
  List,
  Tag,
  Collapse,
  Statistic,
  Row,
  Col,
  Tooltip,
  Alert,
} from "antd";
import {
  SettingOutlined,
  HistoryOutlined,
  SaveOutlined,
  ReloadOutlined,
  InfoCircleOutlined,
  CheckOutlined,
  CloseOutlined,
} from "@ant-design/icons";
import {
  getCurrentRule,
  getRuleHistory,
  updateRule,
  resetRuleToDefault,
} from "../api/index.js";

const { TextArea } = Input;
const { Panel } = Collapse;

const CATEGORY_COLORS = {
  legal: "#1890ff",
  contact: "#52c41a",
  bank: "#fa8c16",
  bid: "#722ed1",
};

function RuleConfig() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [currentRule, setCurrentRule] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [totalWeight, setTotalWeight] = useState(0);

  useEffect(() => {
    loadRule();
    loadHistory();
  }, []);

  const loadRule = async () => {
    setLoading(true);
    try {
      const rule = await getCurrentRule();
      setCurrentRule(rule);
      form.setFieldsValue({
        name: rule.name,
        description: rule.description,
        dimensions: rule.dimensions,
        ...rule.thresholds,
      });
      calculateTotalWeight(rule.dimensions);
    } catch (error) {
      message.error("加载规则配置失败");
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const data = await getRuleHistory();
      setHistory(data);
    } catch (error) {
      console.error("加载历史记录失败:", error);
    }
  };

  const calculateTotalWeight = (dimensions) => {
    const total = dimensions
      .filter((d) => d.enabled)
      .reduce((sum, d) => sum + d.weight, 0);
    setTotalWeight(total);
  };

  const handleValuesChange = (changedValues, allValues) => {
    if (changedValues.dimensions) {
      calculateTotalWeight(allValues.dimensions);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);

      const result = await updateRule({
        name: values.name,
        description: values.description,
        dimensions: values.dimensions,
        thresholds: {
          highRisk: values.highRisk,
          mediumRisk: values.mediumRisk,
          lowRisk: values.lowRisk,
          suspiciousGroup: values.suspiciousGroup,
        },
      });

      setCurrentRule(result);
      message.success("规则配置保存成功，新线索将按新规则判定");
      loadHistory();
    } catch (error) {
      if (error.errorFields) {
        message.warning("请检查表单填写是否正确");
      } else {
        message.error(error.message || "保存失败");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    Modal.confirm({
      title: "确认恢复默认规则",
      content: "确定要将规则恢复为系统默认配置吗？此操作不可撤销。",
      okText: "确认恢复",
      cancelText: "取消",
      onOk: async () => {
        try {
          const result = await resetRuleToDefault();
          setCurrentRule(result);
          form.setFieldsValue({
            name: result.name,
            description: result.description,
            dimensions: result.dimensions,
            ...result.thresholds,
          });
          calculateTotalWeight(result.dimensions);
          message.success("已恢复为默认规则");
          loadHistory();
        } catch (error) {
          message.error("恢复默认规则失败");
        }
      },
    });
  };

  const groupDimensionsByCategory = (dimensions) => {
    const groups = {};
    dimensions.forEach((d) => {
      if (!groups[d.category]) {
        groups[d.category] = {
          label: d.categoryLabel,
          dimensions: [],
        };
      }
      groups[d.category].dimensions.push(d);
    });
    return groups;
  };

  const renderDimensionItem = (dimension, index) => (
    <div
      key={dimension.key}
      style={{
        display: "flex",
        alignItems: "center",
        padding: "12px 16px",
        background: "#fafafa",
        borderRadius: 6,
        marginBottom: 8,
        border: dimension.enabled ? "1px solid #e8e8e8" : "1px dashed #d9d9d9",
        opacity: dimension.enabled ? 1 : 0.6,
      }}
    >
      <Form.Item
        name={["dimensions", index, "enabled"]}
        valuePropName="checked"
        style={{ marginBottom: 0, marginRight: 12 }}
      >
        <Switch size="small" />
      </Form.Item>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 500, marginBottom: 4 }}>
          {dimension.label}
        </div>
        <div style={{ fontSize: 12, color: "#999" }}>
          维度标识：{dimension.key}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ color: "#666", fontSize: 13 }}>权重分：</span>
        <Form.Item
          name={["dimensions", index, "weight"]}
          style={{ marginBottom: 0 }}
        >
          <InputNumber
            min={1}
            max={100}
            size="small"
            style={{ width: 80 }}
            disabled={!dimension.enabled}
          />
        </Form.Item>
      </div>
    </div>
  );

  if (!currentRule) {
    return (
      <Card loading={true}>
        <div style={{ height: 400 }} />
      </Card>
    );
  }

  const groupedDimensions = groupDimensionsByCategory(
    form.getFieldValue("dimensions") || currentRule.dimensions,
  );

  const thresholds = form.getFieldsValue();
  const weightStatus =
    totalWeight >= thresholds.highRisk
      ? "success"
      : totalWeight >= thresholds.mediumRisk
        ? "warning"
        : "error";

  return (
    <div>
      <Card
        title={
          <Space>
            <SettingOutlined />
            <span>团伙判定规则配置</span>
          </Space>
        }
        extra={
          <Space>
            <Button
              icon={<HistoryOutlined />}
              onClick={() => setHistoryVisible(true)}
            >
              历史版本
            </Button>
            <Button icon={<ReloadOutlined />} onClick={handleReset}>
              恢复默认
            </Button>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={saving}
              onClick={handleSave}
            >
              保存规则
            </Button>
          </Space>
        }
      >
        <Form
          form={form}
          layout="vertical"
          onValuesChange={handleValuesChange}
          initialValues={{
            name: currentRule.name,
            description: currentRule.description,
            dimensions: currentRule.dimensions,
            ...currentRule.thresholds,
          }}
        >
          <Row gutter={24}>
            <Col span={16}>
              <Card
                size="small"
                title="关联维度配置"
                extra={
                  <Tooltip title="启用的维度将参与团伙判定，可调整各维度的权重分值">
                    <InfoCircleOutlined style={{ color: "#999" }} />
                  </Tooltip>
                }
                style={{ marginBottom: 16 }}
              >
                {weightStatus === "error" && (
                  <Alert
                    type="error"
                    showIcon
                    message="已启用维度权重总和低于高风险阈值，可能导致无法判定高风险线索"
                    style={{ marginBottom: 12 }}
                  />
                )}
                {weightStatus === "warning" && (
                  <Alert
                    type="warning"
                    showIcon
                    message="已启用维度权重总和低于高风险阈值，请增加权重或降低阈值"
                    style={{ marginBottom: 12 }}
                  />
                )}

                <Collapse defaultActiveKey={Object.keys(groupedDimensions)}>
                  {Object.entries(groupedDimensions).map(
                    ([category, group]) => {
                      const dimIndices = group.dimensions.map((d) =>
                        currentRule.dimensions.findIndex(
                          (dd) => dd.key === d.key,
                        ),
                      );
                      return (
                        <Panel
                          key={category}
                          header={
                            <Space>
                              <Tag
                                color={CATEGORY_COLORS[category]}
                                style={{ margin: 0 }}
                              >
                                {group.label}
                              </Tag>
                              <span style={{ color: "#666", fontSize: 12 }}>
                                {
                                  group.dimensions.filter((d) => d.enabled)
                                    .length
                                }
                                /{group.dimensions.length} 项已启用
                              </span>
                            </Space>
                          }
                        >
                          {group.dimensions.map((dim) => {
                            const idx = currentRule.dimensions.findIndex(
                              (d) => d.key === dim.key,
                            );
                            return renderDimensionItem(dim, idx);
                          })}
                        </Panel>
                      );
                    },
                  )}
                </Collapse>
              </Card>
            </Col>

            <Col span={8}>
              <Card
                size="small"
                title="阈值配置"
                extra={
                  <Tooltip title="设置不同风险等级的分数阈值，以及团伙判定的最低分数">
                    <InfoCircleOutlined style={{ color: "#999" }} />
                  </Tooltip>
                }
                style={{ marginBottom: 16 }}
              >
                <Form.Item
                  label="高风险阈值"
                  name="highRisk"
                  rules={[
                    { required: true, message: "请输入高风险阈值" },
                    {
                      type: "number",
                      min: 1,
                      max: 200,
                      message: "阈值应在 1-200 之间",
                    },
                  ]}
                >
                  <InputNumber
                    min={1}
                    max={200}
                    style={{ width: "100%" }}
                    addonAfter="分"
                  />
                </Form.Item>
                <Form.Item
                  label="中风险阈值"
                  name="mediumRisk"
                  rules={[
                    { required: true, message: "请输入中风险阈值" },
                    {
                      type: "number",
                      min: 1,
                      max: 200,
                      message: "阈值应在 1-200 之间",
                    },
                  ]}
                >
                  <InputNumber
                    min={1}
                    max={200}
                    style={{ width: "100%" }}
                    addonAfter="分"
                  />
                </Form.Item>
                <Form.Item
                  label="低风险阈值"
                  name="lowRisk"
                  rules={[
                    { required: true, message: "请输入低风险阈值" },
                    {
                      type: "number",
                      min: 1,
                      max: 200,
                      message: "阈值应在 1-200 之间",
                    },
                  ]}
                >
                  <InputNumber
                    min={1}
                    max={200}
                    style={{ width: "100%" }}
                    addonAfter="分"
                  />
                </Form.Item>

                <Divider style={{ margin: "12px 0" }} />

                <Form.Item
                  label="团伙判定阈值"
                  name="suspiciousGroup"
                  tooltip="关联得分达到此分数的企业将被纳入团伙分析"
                  rules={[
                    { required: true, message: "请输入团伙判定阈值" },
                    {
                      type: "number",
                      min: 1,
                      max: 200,
                      message: "阈值应在 1-200 之间",
                    },
                  ]}
                >
                  <InputNumber
                    min={1}
                    max={200}
                    style={{ width: "100%" }}
                    addonAfter="分"
                  />
                </Form.Item>
              </Card>

              <Card size="small" title="当前权重统计">
                <Row gutter={16}>
                  <Col span={12}>
                    <Statistic
                      title="已启用维度数"
                      value={
                        currentRule.dimensions.filter((d) => d.enabled).length
                      }
                      suffix={`/ ${currentRule.dimensions.length}`}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="权重总分"
                      value={totalWeight}
                      valueStyle={{
                        color:
                          weightStatus === "success"
                            ? "#52c41a"
                            : weightStatus === "warning"
                              ? "#fa8c16"
                              : "#f5222d",
                      }}
                      suffix="分"
                    />
                  </Col>
                </Row>
              </Card>
            </Col>
          </Row>

          <Divider />

          <Row gutter={24}>
            <Col span={12}>
              <Form.Item label="规则名称" name="name">
                <Input placeholder="请输入规则名称" maxLength={50} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="规则描述" name="description">
                <TextArea
                  placeholder="请输入规则描述"
                  rows={2}
                  maxLength={200}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      <Modal
        title="规则历史版本"
        open={historyVisible}
        onCancel={() => setHistoryVisible(false)}
        footer={[
          <Button key="close" onClick={() => setHistoryVisible(false)}>
            关闭
          </Button>,
        ]}
        width={700}
      >
        <List
          dataSource={[...history].reverse()}
          renderItem={(item, idx) => (
            <List.Item>
              <List.Item.Meta
                title={
                  <Space>
                    <span>{item.name}</span>
                    {item.isActive && (
                      <Tag color="green" icon={<CheckOutlined />}>
                        当前启用
                      </Tag>
                    )}
                    {idx === 0 && !item.isActive && (
                      <Tag color="default">最新版本</Tag>
                    )}
                  </Space>
                }
                description={
                  <div>
                    <div style={{ color: "#666", marginBottom: 4 }}>
                      {item.description || "暂无描述"}
                    </div>
                    <div style={{ fontSize: 12, color: "#999" }}>
                      维度数：{item.dimensions.length} 个，高风险阈值：
                      {item.thresholds.highRisk} 分
                    </div>
                    <div style={{ fontSize: 12, color: "#999" }}>
                      更新时间：
                      {new Date(item.updatedAt).toLocaleString("zh-CN")}
                    </div>
                  </div>
                }
              />
            </List.Item>
          )}
        />
      </Modal>
    </div>
  );
}

export default RuleConfig;
