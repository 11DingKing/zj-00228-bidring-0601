import React, { useState, useEffect } from "react";
import {
  Table,
  Card,
  Row,
  Col,
  Statistic,
  Tag,
  Button,
  Input,
  Space,
} from "antd";
import {
  SearchOutlined,
  EyeOutlined,
  AlertOutlined,
  ProjectOutlined,
  UserOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { getProjects } from "../api/index.js";

const { Search } = Input;

function ProjectList({ onViewProject }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const data = await getProjects();
      setProjects(data);
    } catch (error) {
      console.error("加载项目列表失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProjects = projects.filter(
    (p) =>
      p.name.includes(searchText) ||
      p.projectNo.includes(searchText) ||
      p.purchaser.includes(searchText),
  );

  const totalProjects = projects.length;
  const totalBidCompanies = projects.reduce(
    (sum, p) => sum + (p.bidCompanies || 0),
    0,
  );
  const totalBudget = projects.reduce((sum, p) => sum + p.budget, 0);

  const columns = [
    {
      title: "项目编号",
      dataIndex: "projectNo",
      key: "projectNo",
      width: 160,
      render: (text) => <span style={{ color: "#1890ff" }}>{text}</span>,
    },
    {
      title: "项目名称",
      dataIndex: "name",
      key: "name",
      ellipsis: true,
      render: (text) => <span style={{ fontWeight: 500 }}>{text}</span>,
    },
    {
      title: "采购人",
      dataIndex: "purchaser",
      key: "purchaser",
      width: 180,
    },
    {
      title: "预算金额",
      dataIndex: "budget",
      key: "budget",
      width: 140,
      align: "right",
      render: (value) => (
        <span style={{ fontWeight: 500, color: "#fa8c16" }}>
          ¥{(value / 10000).toFixed(2)}万
        </span>
      ),
    },
    {
      title: "投标企业数",
      dataIndex: "bidCompanies",
      key: "bidCompanies",
      width: 120,
      align: "center",
      render: (value) => <Tag color="blue">{value} 家</Tag>,
    },
    {
      title: "发布日期",
      dataIndex: "publishDate",
      key: "publishDate",
      width: 120,
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      width: 100,
      align: "center",
      render: (status) => {
        const statusMap = {
          bidding: { color: "green", text: "招标中" },
          evaluation: { color: "orange", text: "评标中" },
          completed: { color: "blue", text: "已完成" },
        };
        const s = statusMap[status] || { color: "default", text: status };
        return <Tag color={s.color}>{s.text}</Tag>;
      },
    },
    {
      title: "操作",
      key: "action",
      width: 100,
      align: "center",
      render: (_, record) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => onViewProject(record)}
        >
          查看详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="招标项目总数"
              value={totalProjects}
              prefix={<ProjectOutlined style={{ color: "#1890ff" }} />}
              suffix="个"
              valueStyle={{ color: "#1890ff" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="参与投标企业"
              value={totalBidCompanies}
              prefix={<UserOutlined style={{ color: "#52c41a" }} />}
              suffix="家次"
              valueStyle={{ color: "#52c41a" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="总预算金额"
              value={totalBudget / 10000}
              precision={2}
              prefix="¥"
              suffix="万元"
              valueStyle={{ color: "#fa8c16" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="高风险线索"
              value={12}
              prefix={<WarningOutlined style={{ color: "#f5222d" }} />}
              suffix="条"
              valueStyle={{ color: "#f5222d" }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="招标项目列表"
        extra={
          <Space>
            <Search
              placeholder="搜索项目名称/编号/采购人"
              allowClear
              style={{ width: 300 }}
              onSearch={setSearchText}
              onChange={(e) => setSearchText(e.target.value)}
              prefix={<SearchOutlined />}
            />
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={filteredProjects}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 个项目`,
          }}
        />
      </Card>
    </div>
  );
}

export default ProjectList;
