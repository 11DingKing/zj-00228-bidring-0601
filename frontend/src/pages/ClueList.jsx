import React, { useState, useEffect } from "react";
import {
  Table,
  Card,
  Row,
  Col,
  Statistic,
  Tag,
  Input,
  Select,
  Space,
  Button,
  Progress,
  Descriptions,
  Divider,
  List,
  Modal,
  Collapse,
  Tooltip,
} from "antd";
import {
  SearchOutlined,
  AlertOutlined,
  ExclamationCircleOutlined,
  TeamOutlined,
  BranchesOutlined,
  FilterOutlined,
  CheckSquareOutlined,
  BarChartOutlined,
  InfoCircleOutlined,
} from "@ant-design/icons";
import { getClues } from "../api/index.js";

const { Search } = Input;
const { Panel } = Collapse;

function ClueList({ onViewProject, onViewWorkbench }) {
  const [clues, setClues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedClue, setSelectedClue] = useState(null);

  useEffect(() => {
    loadClues();
  }, []);

  const loadClues = async () => {
    setLoading(true);
    try {
      const data = await getClues();
      setClues(data);
    } catch (error) {
      console.error("加载线索失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (level) => {
    const colors = {
      high: "#f5222d",
      medium: "#fa8c16",
      low: "#faad14",
      none: "#52c41a",
    };
    return colors[level] || "#999";
  };

  const getRiskTagClass = (level) => {
    const classes = {
      high: "risk-tag-high",
      medium: "risk-tag-medium",
      low: "risk-tag-low",
      none: "risk-tag-none",
    };
    return classes[level] || "";
  };

  const filteredClues = clues.filter((c) => {
    const matchSearch =
      !searchText ||
      c.projectName?.includes(searchText) ||
      c.projectNo?.includes(searchText) ||
      c.name?.includes(searchText) ||
      c.company1?.name?.includes(searchText) ||
      c.company2?.name?.includes(searchText);
    const matchRisk = riskFilter === "all" || c.riskLevel === riskFilter;
    const matchType = typeFilter === "all" || c.clueType === typeFilter;
    return matchSearch && matchRisk && matchType;
  });

  const relationClues = filteredClues.filter((c) => c.clueType === "relation");
  const groupClues = filteredClues.filter((c) => c.clueType === "group");
  const highRiskCount = clues.filter((c) => c.riskLevel === "high").length;
  const mediumRiskCount = clues.filter((c) => c.riskLevel === "medium").length;

  const columns = [
    {
      title: "线索类型",
      dataIndex: "clueType",
      key: "clueType",
      width: 110,
      align: "center",
      render: (type) =>
        type === "group" ? (
          <Tag color="purple" icon={<TeamOutlined />}>
            团伙线索
          </Tag>
        ) : (
          <Tag color="blue" icon={<BranchesOutlined />}>
            关联线索
          </Tag>
        ),
    },
    {
      title: "所属项目",
      dataIndex: "projectName",
      key: "projectName",
      ellipsis: true,
      render: (text, record) => (
        <span
          style={{ color: "#1890ff", cursor: "pointer" }}
          onClick={() =>
            onViewProject({ id: record.projectId, name: record.projectName })
          }
        >
          {text}
        </span>
      ),
    },
    {
      title: "线索概要",
      key: "summary",
      ellipsis: true,
      render: (_, record) => {
        if (record.clueType === "group") {
          return (
            <span style={{ fontWeight: 500 }}>
              <AlertOutlined
                style={{
                  color: getRiskColor(record.riskLevel),
                  marginRight: 6,
                }}
              />
              {record.name}（{record.memberCount}家成员）
            </span>
          );
        }
        return (
          <span>
            <span style={{ fontWeight: 500, color: "#1890ff" }}>
              {record.company1?.name}
            </span>
            <span style={{ margin: "0 8px", color: "#f5222d" }}>↔</span>
            <span style={{ fontWeight: 500, color: "#1890ff" }}>
              {record.company2?.name}
            </span>
          </span>
        );
      },
    },
    {
      title: "风险评分",
      key: "riskScore",
      width: 160,
      render: (_, record) => {
        const score = record.riskScore || record.avgRiskScore || 0;
        const level = record.riskLevel;
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Progress
              type="circle"
              percent={score}
              size="small"
              strokeColor={getRiskColor(level)}
              format={(p) => `${p}分`}
            />
            <Tag className={getRiskTagClass(level)}>{record.riskLabel}</Tag>
          </div>
        );
      },
    },
    {
      title: "问题项",
      key: "issueCount",
      width: 90,
      align: "center",
      render: (_, record) => record.issueCount || record.totalIssues || "-",
    },
    {
      title: "操作",
      key: "action",
      width: 180,
      align: "center",
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<ExclamationCircleOutlined />}
            onClick={() => {
              setSelectedClue(record);
              setDetailModalVisible(true);
            }}
          >
            详情
          </Button>
          <Button
            type="primary"
            size="small"
            icon={<CheckSquareOutlined />}
            onClick={() => onViewWorkbench && onViewWorkbench(record.id)}
          >
            核查
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="线索总数"
              value={clues.length}
              prefix={<AlertOutlined style={{ color: "#1890ff" }} />}
              suffix="条"
              valueStyle={{ color: "#1890ff" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="高风险线索"
              value={highRiskCount}
              prefix={
                <ExclamationCircleOutlined style={{ color: "#f5222d" }} />
              }
              suffix="条"
              valueStyle={{ color: "#f5222d" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="中风险线索"
              value={mediumRiskCount}
              prefix={
                <ExclamationCircleOutlined style={{ color: "#fa8c16" }} />
              }
              suffix="条"
              valueStyle={{ color: "#fa8c16" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="疑似团伙"
              value={clues.filter((c) => c.clueType === "group").length}
              prefix={<TeamOutlined style={{ color: "#722ed1" }} />}
              suffix="组"
              valueStyle={{ color: "#722ed1" }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="围标线索汇总"
        extra={
          <Space>
            <Select
              value={typeFilter}
              onChange={setTypeFilter}
              style={{ width: 130 }}
              options={[
                { value: "all", label: "全部类型" },
                { value: "relation", label: "关联线索" },
                { value: "group", label: "团伙线索" },
              ]}
            />
            <Select
              value={riskFilter}
              onChange={setRiskFilter}
              style={{ width: 130 }}
              options={[
                { value: "all", label: "全部风险" },
                { value: "high", label: "高风险" },
                { value: "medium", label: "中风险" },
                { value: "low", label: "低风险" },
              ]}
            />
            <Search
              placeholder="搜索项目/企业名称"
              allowClear
              style={{ width: 240 }}
              onSearch={setSearchText}
              onChange={(e) => setSearchText(e.target.value)}
              prefix={<SearchOutlined />}
            />
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={filteredClues}
          rowKey={(r) => `${r.clueType}-${r.projectId}-${r.id}`}
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条线索`,
          }}
        />
      </Card>

      <Modal
        title="线索详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalVisible(false)}>
            关闭
          </Button>,
          <Button
            key="workbench"
            type="primary"
            icon={<CheckSquareOutlined />}
            onClick={() => {
              setDetailModalVisible(false);
              onViewWorkbench && onViewWorkbench(selectedClue.id);
            }}
          >
            进入核查工作台
          </Button>,
        ]}
        width={700}
      >
        {selectedClue && (
          <div>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="所属项目">
                {selectedClue.projectName}
              </Descriptions.Item>
              <Descriptions.Item label="项目编号">
                {selectedClue.projectNo}
              </Descriptions.Item>
              <Descriptions.Item label="线索类型">
                {selectedClue.clueType === "group" ? "团伙线索" : "关联线索"}
              </Descriptions.Item>
              <Descriptions.Item label="风险等级">
                <Tag className={getRiskTagClass(selectedClue.riskLevel)}>
                  {selectedClue.riskLabel}（
                  {selectedClue.riskScore || selectedClue.avgRiskScore}分）
                </Tag>
              </Descriptions.Item>
              {selectedClue.ruleName && (
                <Descriptions.Item label="判定规则" span={2}>
                  <Space>
                    <span style={{ color: "#666" }}>
                      {selectedClue.ruleName}
                    </span>
                    <Tooltip title="线索得分基于此规则版本计算">
                      <InfoCircleOutlined
                        style={{ color: "#999", fontSize: 12 }}
                      />
                    </Tooltip>
                  </Space>
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider style={{ margin: "16px 0" }} />

            <div className="modal-section">
              <div
                className="modal-section-title"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Space>
                  <BarChartOutlined style={{ color: "#1890ff" }} />
                  <span>得分构成复盘</span>
                </Space>
                <span style={{ fontSize: 12, color: "#999" }}>
                  总分：
                  {selectedClue.riskScore ||
                    selectedClue.avgRiskScore ||
                    0} / {selectedClue.maxRiskScore || "-"} 分
                </span>
              </div>

              {selectedClue.scoreDetails &&
              selectedClue.scoreDetails.length > 0 ? (
                <div style={{ marginTop: 12 }}>
                  {selectedClue.scoreDetails.map((sd, idx) => (
                    <div key={sd.dimensionKey} style={{ marginBottom: 12 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: 4,
                          fontSize: 13,
                        }}
                      >
                        <span style={{ fontWeight: 500 }}>
                          {sd.dimensionLabel}
                        </span>
                        <Space size="small">
                          {sd.hitCount !== undefined && (
                            <Tag color="blue" style={{ margin: 0 }}>
                              命中 {sd.hitCount} 次
                            </Tag>
                          )}
                          <span style={{ color: "#1890ff", fontWeight: 600 }}>
                            +{sd.totalWeight || sd.weight} 分
                          </span>
                        </Space>
                      </div>
                      <Progress
                        percent={Math.round(
                          ((sd.totalWeight || sd.weight) /
                            (selectedClue.maxRiskScore ||
                              selectedClue.riskScore ||
                              selectedClue.avgRiskScore ||
                              100)) *
                            100,
                        )}
                        showInfo={false}
                        size="small"
                        strokeColor="#1890ff"
                        style={{ marginBottom: 4 }}
                      />
                      {sd.detail && (
                        <div
                          style={{
                            fontSize: 12,
                            color: "#666",
                            whiteSpace: "pre-line",
                            padding: "4px 8px",
                            background: "#f5f5f5",
                            borderRadius: 4,
                          }}
                        >
                          {sd.detail}
                        </div>
                      )}
                      {sd.details && sd.details.length > 0 && (
                        <Collapse ghost size="small" style={{ marginTop: 4 }}>
                          <Panel
                            header={
                              <span style={{ fontSize: 12, color: "#999" }}>
                                查看 {sd.details.length} 条命中明细
                              </span>
                            }
                            key={idx}
                          >
                            {sd.details.map((d, dIdx) => (
                              <div
                                key={dIdx}
                                style={{
                                  fontSize: 12,
                                  padding: "6px 8px",
                                  borderBottom: "1px dashed #e8e8e8",
                                }}
                              >
                                <div
                                  style={{
                                    color: "#1890ff",
                                    marginBottom: 2,
                                  }}
                                >
                                  {d.company1Name} ↔ {d.company2Name}
                                  <Tag
                                    style={{ float: "right", margin: 0 }}
                                    color="green"
                                  >
                                    +{d.weight}分
                                  </Tag>
                                </div>
                                <div
                                  style={{
                                    color: "#666",
                                    whiteSpace: "pre-line",
                                  }}
                                >
                                  {d.detail}
                                </div>
                              </div>
                            ))}
                          </Panel>
                        </Collapse>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    padding: "20px",
                    color: "#999",
                  }}
                >
                  暂无得分明细
                </div>
              )}
            </div>

            <Divider style={{ margin: "16px 0" }} />

            {selectedClue.clueType === "group" ? (
              <div className="modal-section">
                <div className="modal-section-title">
                  团伙成员（{selectedClue.memberCount}家）
                </div>
                <List
                  size="small"
                  dataSource={selectedClue.members}
                  renderItem={(m) => (
                    <List.Item>
                      <Tag color="geekblue">{m.name}</Tag>
                    </List.Item>
                  )}
                />
              </div>
            ) : (
              <div className="modal-section">
                <div className="modal-section-title">
                  关联问题（{selectedClue.issueCount}项）
                </div>
                {selectedClue.issues?.map((issue, index) => (
                  <div
                    key={index}
                    className={`issue-detail-item ${issue.severity}`}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 8,
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{issue.label}</span>
                      <Tag
                        color={
                          issue.severity === "high"
                            ? "red"
                            : issue.severity === "medium"
                              ? "orange"
                              : "gold"
                        }
                      >
                        {issue.severity === "high"
                          ? "高风险"
                          : issue.severity === "medium"
                            ? "中风险"
                            : "低风险"}
                      </Tag>
                    </div>
                    <div style={{ whiteSpace: "pre-line", color: "#595959" }}>
                      {issue.detail}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default ClueList;
