import React, { useState, useEffect } from "react";
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Button,
  Space,
  Tabs,
  List,
  Avatar,
  Modal,
  Descriptions,
  Progress,
  Divider,
  Form,
  Input,
  Select,
  message,
} from "antd";
import {
  ArrowLeftOutlined,
  AlertOutlined,
  TeamOutlined,
  UserOutlined,
  EyeOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  EditOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import {
  getProjectDetail,
  getCompanyDetail,
  getInvestigations,
  addInvestigation,
} from "../api/index.js";

const { TextArea } = Input;
const { Option } = Select;

function ProjectDetail({ projectId, projectName, onBack }) {
  const [projectData, setProjectData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [relationModalVisible, setRelationModalVisible] = useState(false);
  const [selectedRelation, setSelectedRelation] = useState(null);
  const [companyModalVisible, setCompanyModalVisible] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [investigationModalVisible, setInvestigationModalVisible] =
    useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [investigations, setInvestigations] = useState([]);
  const [form] = Form.useForm();

  useEffect(() => {
    if (projectId) {
      loadProjectDetail();
      loadInvestigations();
    }
  }, [projectId]);

  const loadProjectDetail = async () => {
    setLoading(true);
    try {
      const data = await getProjectDetail(projectId);
      setProjectData(data);
    } catch (error) {
      console.error("加载项目详情失败:", error);
      message.error("加载项目详情失败");
    } finally {
      setLoading(false);
    }
  };

  const loadInvestigations = async () => {
    try {
      const data = await getInvestigations(projectId);
      setInvestigations(data);
    } catch (error) {
      console.error("加载核查记录失败:", error);
    }
  };

  const handleViewRelation = (relation) => {
    setSelectedRelation(relation);
    setRelationModalVisible(true);
  };

  const handleViewCompany = async (companyId) => {
    try {
      const data = await getCompanyDetail(companyId);
      setSelectedCompany(data);
      setCompanyModalVisible(true);
    } catch (error) {
      console.error("加载企业详情失败:", error);
    }
  };

  const handleOpenInvestigation = (group) => {
    setSelectedGroup(group);
    form.setFieldsValue({
      groupId: group.id,
      groupName: group.name,
      status: "pending",
    });
    setInvestigationModalVisible(true);
  };

  const handleSubmitInvestigation = async (values) => {
    try {
      await addInvestigation({
        projectId,
        projectName,
        groupId: selectedGroup.id,
        groupName: selectedGroup.name,
        ...values,
      });
      message.success("核查结论登记成功");
      setInvestigationModalVisible(false);
      form.resetFields();
      loadInvestigations();
    } catch (error) {
      console.error("提交核查记录失败:", error);
      message.error("提交失败，请重试");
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

  const renderIssueIcons = (issues) => {
    const typeIcons = {
      same_legal_person: "法人相同",
      shareholder_overlap: "股东重叠",
      same_id_card: "身份证相同",
      same_address: "地址相同",
      similar_address: "地址相似",
      same_phone: "电话相同",
      same_contact_phone: "联系人电话相同",
      same_bank_account: "账户相同",
      same_bank: "开户行相同",
      bid_amount_similar: "报价接近",
    };

    return issues.map((issue, index) => (
      <Tag
        key={index}
        className="issue-tag"
        color={
          issue.severity === "high"
            ? "red"
            : issue.severity === "medium"
              ? "orange"
              : "gold"
        }
      >
        {typeIcons[issue.type] || issue.label}
      </Tag>
    ));
  };

  const groupColumns = [
    {
      title: "团伙名称",
      dataIndex: "name",
      key: "name",
      width: 160,
      render: (text, record) => (
        <Space>
          <AlertOutlined
            style={{ color: getRiskColor(record.riskLevel), fontSize: 18 }}
          />
          <span style={{ fontWeight: 500 }}>{text}</span>
        </Space>
      ),
    },
    {
      title: "成员数",
      dataIndex: "memberCount",
      key: "memberCount",
      width: 80,
      align: "center",
      render: (value) => <Tag color="blue">{value} 家</Tag>,
    },
    {
      title: "风险评分",
      dataIndex: "avgRiskScore",
      key: "avgRiskScore",
      width: 200,
      render: (score, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Progress
            type="circle"
            percent={score}
            size="small"
            strokeColor={getRiskColor(record.riskLevel)}
            format={(percent) => `${percent}分`}
          />
          <Tag className={getRiskTagClass(record.riskLevel)}>
            {record.riskLabel}
          </Tag>
        </div>
      ),
    },
    {
      title: "关联线索数",
      dataIndex: "relationCount",
      key: "relationCount",
      width: 100,
      align: "center",
    },
    {
      title: "问题总数",
      dataIndex: "totalIssues",
      key: "totalIssues",
      width: 100,
      align: "center",
    },
    {
      title: "成员企业",
      dataIndex: "members",
      key: "members",
      render: (members) => (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {members.map((m) => (
            <Tag
              key={m.id}
              color="geekblue"
              style={{ cursor: "pointer" }}
              onClick={() => handleViewCompany(m.id)}
            >
              {m.name}
            </Tag>
          ))}
        </div>
      ),
    },
    {
      title: "操作",
      key: "action",
      width: 120,
      align: "center",
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleOpenInvestigation(record)}
          >
            登记核查
          </Button>
        </Space>
      ),
    },
  ];

  const relationColumns = [
    {
      title: "企业A",
      dataIndex: "company1",
      key: "company1",
      width: 180,
      render: (company) => (
        <span
          className="company-name"
          style={{ cursor: "pointer", color: "#1890ff" }}
          onClick={() => handleViewCompany(company.id)}
        >
          {company.name}
        </span>
      ),
    },
    {
      title: "关联关系",
      key: "relation",
      width: 60,
      align: "center",
      render: () => (
        <AlertOutlined style={{ color: "#f5222d", fontSize: 20 }} />
      ),
    },
    {
      title: "企业B",
      dataIndex: "company2",
      key: "company2",
      width: 180,
      render: (company) => (
        <span
          className="company-name"
          style={{ cursor: "pointer", color: "#1890ff" }}
          onClick={() => handleViewCompany(company.id)}
        >
          {company.name}
        </span>
      ),
    },
    {
      title: "风险评分",
      dataIndex: "riskScore",
      key: "riskScore",
      width: 180,
      render: (score, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div className="score-bar">
              <div
                className="score-bar-fill"
                style={{
                  width: `${score}%`,
                  backgroundColor: getRiskColor(record.riskLevel),
                }}
              />
            </div>
          </div>
          <span
            style={{
              fontWeight: 600,
              color: getRiskColor(record.riskLevel),
              minWidth: 50,
            }}
          >
            {score}分
          </span>
        </div>
      ),
    },
    {
      title: "风险等级",
      dataIndex: "riskLabel",
      key: "riskLabel",
      width: 100,
      align: "center",
      render: (text, record) => (
        <Tag className={getRiskTagClass(record.riskLevel)}>{text}</Tag>
      ),
    },
    {
      title: "关联类型",
      dataIndex: "issues",
      key: "issues",
      render: (issues) => (
        <div style={{ display: "flex", flexWrap: "wrap" }}>
          {renderIssueIcons(issues)}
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
          onClick={() => handleViewRelation(record)}
        >
          查看详情
        </Button>
      ),
    },
  ];

  const companyColumns = [
    {
      title: "企业名称",
      dataIndex: "name",
      key: "name",
      render: (text, record) => (
        <Space>
          <Avatar icon={<UserOutlined />} />
          <span
            style={{
              cursor: "pointer",
              color: record.hasRelation ? "#1890ff" : "#333",
              fontWeight: 500,
            }}
            onClick={() => handleViewCompany(record.id)}
          >
            {text}
          </span>
          {record.hasRelation && <Tag color="red">有关联</Tag>}
        </Space>
      ),
    },
    {
      title: "投标金额",
      dataIndex: "bidAmount",
      key: "bidAmount",
      width: 150,
      align: "right",
      render: (value) => (
        <span style={{ fontWeight: 500, color: "#fa8c16" }}>
          ¥{value?.toLocaleString()}
        </span>
      ),
    },
  ];

  const tabItems = [
    {
      key: "groups",
      label: (
        <span>
          <AlertOutlined />
          疑似围标团伙
          {projectData?.suspiciousGroups?.length > 0 && (
            <Tag color="red" style={{ marginLeft: 8 }}>
              {projectData.suspiciousGroups.length}
            </Tag>
          )}
        </span>
      ),
      children: (
        <Table
          columns={groupColumns}
          dataSource={projectData?.suspiciousGroups || []}
          rowKey="id"
          pagination={false}
          expandable={{
            expandedRowRender: (record) => (
              <Card size="small" title="团伙成员详细关联">
                <List
                  size="small"
                  dataSource={projectData?.relations?.filter(
                    (r) =>
                      record.members.some((m) => m.id === r.company1.id) &&
                      record.members.some((m) => m.id === r.company2.id),
                  )}
                  renderItem={(item) => (
                    <List.Item
                      actions={[
                        <Button
                          type="link"
                          size="small"
                          onClick={() => handleViewRelation(item)}
                        >
                          查看详情
                        </Button>,
                      ]}
                    >
                      <List.Item.Meta
                        avatar={
                          <ExclamationCircleOutlined
                            style={{
                              color: getRiskColor(item.riskLevel),
                              fontSize: 24,
                            }}
                          />
                        }
                        title={
                          <span>
                            <span
                              style={{ color: "#1890ff", cursor: "pointer" }}
                              onClick={() =>
                                handleViewCompany(item.company1.id)
                              }
                            >
                              {item.company1.name}
                            </span>
                            {" ↔ "}
                            <span
                              style={{ color: "#1890ff", cursor: "pointer" }}
                              onClick={() =>
                                handleViewCompany(item.company2.id)
                              }
                            >
                              {item.company2.name}
                            </span>
                          </span>
                        }
                        description={
                          <div>
                            {renderIssueIcons(item.issues)}
                            <span
                              style={{
                                marginLeft: 8,
                                fontWeight: 600,
                                color: getRiskColor(item.riskLevel),
                              }}
                            >
                              {item.riskScore}分
                            </span>
                          </div>
                        }
                      />
                    </List.Item>
                  )}
                />
              </Card>
            ),
          }}
        />
      ),
    },
    {
      key: "relations",
      label: (
        <span>
          <TeamOutlined />
          关联关系明细
          {projectData?.relations?.length > 0 && (
            <Tag color="orange" style={{ marginLeft: 8 }}>
              {projectData.relations.length}
            </Tag>
          )}
        </span>
      ),
      children: (
        <Table
          columns={relationColumns}
          dataSource={projectData?.relations || []}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showTotal: (total) => `共 ${total} 条关联关系`,
          }}
        />
      ),
    },
    {
      key: "companies",
      label: (
        <span>
          <UserOutlined />
          投标企业列表
        </span>
      ),
      children: (
        <Table
          columns={companyColumns}
          dataSource={projectData?.bidCompanies || []}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showTotal: (total) => `共 ${total} 家投标企业`,
          }}
        />
      ),
    },
    {
      key: "investigations",
      label: (
        <span>
          <FileTextOutlined />
          核查记录
          {investigations.length > 0 && (
            <Tag color="blue" style={{ marginLeft: 8 }}>
              {investigations.length}
            </Tag>
          )}
        </span>
      ),
      children: (
        <List
          dataSource={investigations}
          locale={{ emptyText: "暂无核查记录" }}
          renderItem={(item) => (
            <List.Item>
              <List.Item.Meta
                avatar={
                  item.status === "confirmed" ? (
                    <CheckCircleOutlined
                      style={{ color: "#52c41a", fontSize: 24 }}
                    />
                  ) : item.status === "denied" ? (
                    <CloseCircleOutlined
                      style={{ color: "#f5222d", fontSize: 24 }}
                    />
                  ) : (
                    <ExclamationCircleOutlined
                      style={{ color: "#faad14", fontSize: 24 }}
                    />
                  )
                }
                title={
                  <Space>
                    <span style={{ fontWeight: 500 }}>{item.groupName}</span>
                    <Tag
                      color={
                        item.status === "confirmed"
                          ? "green"
                          : item.status === "denied"
                            ? "red"
                            : "orange"
                      }
                    >
                      {item.status === "confirmed"
                        ? "已确认围标"
                        : item.status === "denied"
                          ? "排除嫌疑"
                          : "待核查"}
                    </Tag>
                  </Space>
                }
                description={
                  <div>
                    <p style={{ marginBottom: 4 }}>
                      核查结论：{item.conclusion || "暂无"}
                    </p>
                    <p style={{ color: "#999", fontSize: 12, margin: 0 }}>
                      登记时间：{new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                }
              />
            </List.Item>
          )}
        />
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={onBack}>
          返回列表
        </Button>
      </div>

      <Card loading={loading} style={{ marginBottom: 24 }}>
        <Descriptions title={projectName} bordered column={2}>
          <Descriptions.Item label="项目编号">
            {projectData?.projectNo}
          </Descriptions.Item>
          <Descriptions.Item label="采购人">
            {projectData?.purchaser}
          </Descriptions.Item>
          <Descriptions.Item label="预算金额">
            <span style={{ color: "#fa8c16", fontWeight: 600 }}>
              ¥{projectData?.budget?.toLocaleString()}
            </span>
          </Descriptions.Item>
          <Descriptions.Item label="采购内容">
            {projectData?.purchaseContent}
          </Descriptions.Item>
          <Descriptions.Item label="发布日期">
            {projectData?.publishDate}
          </Descriptions.Item>
          <Descriptions.Item label="投标截止">
            {projectData?.bidDeadline}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="投标企业数"
              value={projectData?.statistics?.totalBidCompanies || 0}
              suffix="家"
              valueStyle={{ color: "#1890ff" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="关联企业数"
              value={projectData?.statistics?.relatedCompanies || 0}
              suffix="家"
              valueStyle={{ color: "#fa8c16" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="关联关系数"
              value={projectData?.statistics?.totalRelations || 0}
              suffix="条"
              valueStyle={{ color: "#faad14" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="stat-card">
            <Statistic
              title="疑似围标团伙"
              value={projectData?.statistics?.suspiciousGroupCount || 0}
              suffix="组"
              valueStyle={{ color: "#f5222d" }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Tabs items={tabItems} defaultActiveKey="groups" />
      </Card>

      <Modal
        title="关联关系详情"
        open={relationModalVisible}
        onCancel={() => setRelationModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setRelationModalVisible(false)}>
            关闭
          </Button>,
        ]}
        width={700}
      >
        {selectedRelation && (
          <div>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <Space size="large" align="center">
                <div
                  style={{
                    padding: "12px 20px",
                    background: "#f0f5ff",
                    borderRadius: 8,
                    cursor: "pointer",
                    color: "#1890ff",
                  }}
                  onClick={() => {
                    handleViewCompany(selectedRelation.company1.id);
                    setRelationModalVisible(false);
                  }}
                >
                  <div style={{ fontWeight: 600 }}>
                    {selectedRelation.company1.name}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 30,
                    color: getRiskColor(selectedRelation.riskLevel),
                  }}
                >
                  <ExclamationCircleOutlined />
                </div>
                <div
                  style={{
                    padding: "12px 20px",
                    background: "#f0f5ff",
                    borderRadius: 8,
                    cursor: "pointer",
                    color: "#1890ff",
                  }}
                  onClick={() => {
                    handleViewCompany(selectedRelation.company2.id);
                    setRelationModalVisible(false);
                  }}
                >
                  <div style={{ fontWeight: 600 }}>
                    {selectedRelation.company2.name}
                  </div>
                </div>
              </Space>
              <div style={{ marginTop: 16 }}>
                <Tag
                  className={getRiskTagClass(selectedRelation.riskLevel)}
                  style={{ fontSize: 16, padding: "4px 12px" }}
                >
                  风险评分：{selectedRelation.riskScore}分 -{" "}
                  {selectedRelation.riskLabel}
                </Tag>
              </div>
            </div>

            <Divider style={{ margin: "16px 0" }} />

            <div className="modal-section">
              <div className="modal-section-title">
                发现的关联问题（共 {selectedRelation.issueCount} 项）
              </div>
              {selectedRelation.issues.map((issue, index) => (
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
          </div>
        )}
      </Modal>

      <Modal
        title="企业详情"
        open={companyModalVisible}
        onCancel={() => setCompanyModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setCompanyModalVisible(false)}>
            关闭
          </Button>,
        ]}
        width={800}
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
              <Descriptions.Item label="银行账号">
                {selectedCompany.bankAccount}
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
                          <span
                            style={{ color: "#1890ff", cursor: "pointer" }}
                            onClick={() => handleViewCompany(otherCompany.id)}
                          >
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

      <Modal
        title="登记核查结论"
        open={investigationModalVisible}
        onCancel={() => setInvestigationModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmitInvestigation}
        >
          <Form.Item label="涉及团伙" name="groupName">
            <Input disabled />
          </Form.Item>
          <Form.Item
            label="核查结论"
            name="conclusion"
            rules={[{ required: true, message: "请输入核查结论" }]}
          >
            <TextArea rows={4} placeholder="请输入核查结论..." />
          </Form.Item>
          <Form.Item
            label="核查状态"
            name="status"
            rules={[{ required: true, message: "请选择核查状态" }]}
          >
            <Select placeholder="请选择核查状态">
              <Option value="pending">待核查</Option>
              <Option value="confirmed">已确认围标</Option>
              <Option value="denied">排除嫌疑</Option>
            </Select>
          </Form.Item>
          <Form.Item label="核查人" name="investigator">
            <Input placeholder="请输入核查人姓名" />
          </Form.Item>
          <Form.Item>
            <Space style={{ width: "100%", justifyContent: "flex-end" }}>
              <Button onClick={() => setInvestigationModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                提交
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default ProjectDetail;
