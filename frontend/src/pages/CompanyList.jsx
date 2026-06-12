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
  Descriptions,
  Divider,
  List,
  Modal,
  Avatar,
  Progress,
} from "antd";
import {
  SearchOutlined,
  ApartmentOutlined,
  UserOutlined,
  EyeOutlined,
  ExclamationCircleOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { getCompanies, getCompanyDetail } from "../api/index.js";

const { Search } = Input;

function CompanyList() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    loadCompanies();
  }, []);

  const loadCompanies = async () => {
    setLoading(true);
    try {
      const data = await getCompanies();
      setCompanies(data);
    } catch (error) {
      console.error("加载企业列表失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewCompany = async (companyId) => {
    setDetailLoading(true);
    try {
      const data = await getCompanyDetail(companyId);
      setSelectedCompany(data);
      setDetailModalVisible(true);
    } catch (error) {
      console.error("加载企业详情失败:", error);
    } finally {
      setDetailLoading(false);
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

  const filteredCompanies = companies.filter((c) => {
    const matchSearch =
      !searchText ||
      c.name?.includes(searchText) ||
      c.unifiedSocialCode?.includes(searchText) ||
      c.legalPerson?.includes(searchText) ||
      c.address?.includes(searchText);
    const matchRisk = riskFilter === "all" || c.riskLevel === riskFilter;
    return matchSearch && matchRisk;
  });

  const totalCompanies = companies.length;
  const highRiskCompanies = companies.filter(
    (c) => c.riskLevel === "high",
  ).length;
  const relatedCompanies = companies.filter((c) => c.relationCount > 0).length;
  const avgRiskScore =
    companies.length > 0
      ? Math.round(
          companies.reduce((sum, c) => sum + c.riskScore, 0) / companies.length,
        )
      : 0;

  const columns = [
    {
      title: "企业名称",
      dataIndex: "name",
      key: "name",
      render: (text, record) => (
        <Space>
          <Avatar
            size="small"
            icon={<ApartmentOutlined />}
            style={{ backgroundColor: getRiskColor(record.riskLevel) }}
          />
          <span
            style={{ cursor: "pointer", color: "#1890ff", fontWeight: 500 }}
            onClick={() => handleViewCompany(record.id)}
          >
            {text}
          </span>
        </Space>
      ),
    },
    {
      title: "统一社会信用代码",
      dataIndex: "unifiedSocialCode",
      key: "unifiedSocialCode",
      width: 220,
      render: (text) => (
        <span style={{ fontSize: 12, fontFamily: "monospace" }}>{text}</span>
      ),
    },
    {
      title: "法定代表人",
      dataIndex: "legalPerson",
      key: "legalPerson",
      width: 100,
      align: "center",
    },
    {
      title: "注册地址",
      dataIndex: "address",
      key: "address",
      ellipsis: true,
    },
    {
      title: "投标项目数",
      dataIndex: "bidProjectCount",
      key: "bidProjectCount",
      width: 110,
      align: "center",
      render: (value) => <Tag color="blue">{value} 个</Tag>,
    },
    {
      title: "关联企业数",
      dataIndex: "relationCount",
      key: "relationCount",
      width: 110,
      align: "center",
      render: (value) =>
        value > 0 ? <Tag color="orange">{value} 家</Tag> : <Tag>0 家</Tag>,
    },
    {
      title: "风险评分",
      key: "riskScore",
      width: 160,
      render: (_, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Progress
            type="circle"
            percent={record.riskScore}
            size="small"
            strokeColor={getRiskColor(record.riskLevel)}
            format={(p) => `${p}分`}
          />
          <Tag className={getRiskTagClass(record.riskLevel)}>
            {record.riskLabel}
          </Tag>
        </div>
      ),
    },
    {
      title: "操作",
      key: "action",
      width: 100,
      align: "center",
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => handleViewCompany(record.id)}
        >
          详情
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
              title="企业总数"
              value={totalCompanies}
              prefix={<ApartmentOutlined style={{ color: "#1890ff" }} />}
              suffix="家"
              valueStyle={{ color: "#1890ff" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="高风险企业"
              value={highRiskCompanies}
              prefix={
                <ExclamationCircleOutlined style={{ color: "#f5222d" }} />
              }
              suffix="家"
              valueStyle={{ color: "#f5222d" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="有关联企业"
              value={relatedCompanies}
              prefix={
                <SafetyCertificateOutlined style={{ color: "#fa8c16" }} />
              }
              suffix="家"
              valueStyle={{ color: "#fa8c16" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="平均风险分"
              value={avgRiskScore}
              prefix={
                <ExclamationCircleOutlined style={{ color: "#faad14" }} />
              }
              suffix="分"
              valueStyle={{ color: "#faad14" }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="企业档案"
        extra={
          <Space>
            <Select
              value={riskFilter}
              onChange={setRiskFilter}
              style={{ width: 130 }}
              options={[
                { value: "all", label: "全部风险" },
                { value: "high", label: "高风险" },
                { value: "medium", label: "中风险" },
                { value: "low", label: "低风险" },
                { value: "none", label: "无风险" },
              ]}
            />
            <Search
              placeholder="搜索企业名称/信用代码/法人"
              allowClear
              style={{ width: 280 }}
              onSearch={setSearchText}
              onChange={(e) => setSearchText(e.target.value)}
              prefix={<SearchOutlined />}
            />
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={filteredCompanies}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 家企业`,
          }}
        />
      </Card>

      <Modal
        title="企业详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalVisible(false)}>
            关闭
          </Button>,
        ]}
        width={800}
        loading={detailLoading}
      >
        {selectedCompany && (
          <div>
            <Descriptions
              title={selectedCompany.name}
              bordered
              column={2}
              size="small"
            >
              <Descriptions.Item label="统一社会信用代码">
                {selectedCompany.unifiedSocialCode}
              </Descriptions.Item>
              <Descriptions.Item label="法定代表人">
                {selectedCompany.legalPerson}
              </Descriptions.Item>
              <Descriptions.Item label="注册地址" span={2}>
                {selectedCompany.address}
              </Descriptions.Item>
              <Descriptions.Item label="联系电话">
                {selectedCompany.phone}
              </Descriptions.Item>
              <Descriptions.Item label="联系人">
                {selectedCompany.contact}
              </Descriptions.Item>
              <Descriptions.Item label="联系人电话">
                {selectedCompany.contactPhone}
              </Descriptions.Item>
              <Descriptions.Item label="开户银行">
                {selectedCompany.bankName}
              </Descriptions.Item>
            </Descriptions>

            <Divider style={{ margin: "16px 0" }} />

            <div className="modal-section">
              <div className="modal-section-title">股东信息</div>
              <List
                size="small"
                dataSource={selectedCompany.shareholders}
                renderItem={(item) => (
                  <List.Item>
                    <span>{item.name}</span>
                    <Tag color="blue">占股 {item.shareRatio}%</Tag>
                  </List.Item>
                )}
              />
            </div>

            <Divider style={{ margin: "16px 0" }} />

            <div className="modal-section">
              <div className="modal-section-title">
                <Space>
                  <span>参与投标项目</span>
                  <Tag color={getRiskColor(selectedCompany.overallRiskLevel)}>
                    综合风险：{selectedCompany.overallRiskLabel}（
                    {selectedCompany.overallRiskScore}分）
                  </Tag>
                </Space>
              </div>
              <List
                size="small"
                dataSource={selectedCompany.relatedProjects}
                renderItem={(item) => (
                  <List.Item>
                    <span>{item.name}</span>
                    <span style={{ color: "#fa8c16" }}>
                      ¥{item.bidAmount?.toLocaleString()}
                    </span>
                  </List.Item>
                )}
              />
            </div>

            {selectedCompany.relations?.length > 0 && (
              <>
                <Divider style={{ margin: "16px 0" }} />
                <div className="modal-section">
                  <div className="modal-section-title">
                    关联企业（{selectedCompany.relations.length}条）
                  </div>
                  <List
                    size="small"
                    dataSource={selectedCompany.relations.slice(0, 5)}
                    renderItem={(item) => {
                      const otherCompany =
                        item.company1.id === selectedCompany.id
                          ? item.company2
                          : item.company1;
                      return (
                        <List.Item>
                          <span style={{ color: "#1890ff" }}>
                            {otherCompany.name}
                          </span>
                          <Tag className={getRiskTagClass(item.riskLevel)}>
                            {item.riskLabel}
                          </Tag>
                        </List.Item>
                      );
                    }}
                  />
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default CompanyList;
