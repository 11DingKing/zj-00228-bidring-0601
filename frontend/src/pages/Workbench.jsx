import React, { useState, useEffect } from "react";
import {
  Layout,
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
  Avatar,
  Descriptions,
  Divider,
  List,
  Modal,
  Form,
  Upload,
  Steps,
  Timeline,
  Empty,
  Dropdown,
  Menu,
  message,
  Tabs,
  Tooltip,
  Radio,
  DatePicker,
} from "antd";
import {
  SearchOutlined,
  UserOutlined,
  TeamOutlined,
  BranchesOutlined,
  FileTextOutlined,
  PaperClipOutlined,
  MessageOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  PlusOutlined,
  UploadOutlined,
  ArrowRightOutlined,
  MoreOutlined,
  FilterOutlined,
  ReloadOutlined,
  ArrowLeftOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import {
  getAssignments,
  getInvestigators,
  getAnnotations,
  getEvidences,
  getWorkflowLogs,
  getWorkflowConstants,
  createAssignment,
  createAnnotation,
  createEvidence,
  transitionWorkflow,
  updateAssignment,
  getClues,
} from "../api/index.js";

const { Header, Content, Sider } = Layout;
const { Search } = Input;
const { Option } = Select;
const { TextArea } = Input;

const CURRENT_USER = {
  id: "user-001",
  name: "李建国",
  role: "senior",
  title: "高级核查员",
  department: "监管一科",
};

const PRIORITY_COLORS = {
  high: "red",
  medium: "orange",
  low: "blue",
};

const PRIORITY_LABELS = {
  high: "高优先级",
  medium: "中优先级",
  low: "低优先级",
};

const ANNOTATION_TYPE_CONFIG = {
  note: { label: "工作笔记", color: "blue", icon: <MessageOutlined /> },
  question: { label: "待解决问题", color: "orange", icon: <ExclamationCircleOutlined /> },
  review: { label: "复核意见", color: "purple", icon: <CheckCircleOutlined /> },
};

const FILE_TYPE_ICONS = {
  pdf: { icon: <FileTextOutlined />, color: "#f5222d" },
  image: { icon: <PaperClipOutlined />, color: "#1890ff" },
  excel: { icon: <FileTextOutlined />, color: "#52c41a" },
  other: { icon: <PaperClipOutlined />, color: "#8c8c8c" },
};

const formatFileSize = (bytes) => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};

function Workbench({ initialClueId, onViewClueList, onBack }) {
  const [assignments, setAssignments] = useState([]);
  const [investigators, setInvestigators] = useState([]);
  const [clues, setClues] = useState([]);
  const [workflowConstants, setWorkflowConstants] = useState({
    WORKFLOW_STATUS: {},
    WORKFLOW_STATUS_LABELS: {},
    WORKFLOW_STATUS_COLORS: {},
  });
  const [loading, setLoading] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [annotations, setAnnotations] = useState([]);
  const [evidences, setEvidences] = useState([]);
  const [workflowLogs, setWorkflowLogs] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState("my");

  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [assignForm] = Form.useForm();
  const [assigningClue, setAssigningClue] = useState(null);

  const [annotationModalVisible, setAnnotationModalVisible] = useState(false);
  const [annotationForm] = Form.useForm();

  const [evidenceModalVisible, setEvidenceModalVisible] = useState(false);
  const [evidenceForm] = Form.useForm();

  const [transitionModalVisible, setTransitionModalVisible] = useState(false);
  const [transitionForm] = Form.useForm();
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    loadBaseData();
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [viewMode]);

  useEffect(() => {
    if (initialClueId && clues.length > 0) {
      const existing = assignments.find((a) => a.clueId === initialClueId);
      if (existing) {
        handleSelectAssignment(existing);
      }
    }
  }, [assignments, initialClueId, clues]);

  const loadBaseData = async () => {
    try {
      const [inv, wfConst, clueList] = await Promise.all([
        getInvestigators(),
        getWorkflowConstants(),
        getClues(),
      ]);
      setInvestigators(inv);
      setWorkflowConstants(wfConst);
      setClues(clueList);
    } catch (error) {
      message.error("加载基础数据失败");
      console.error(error);
    }
  };

  const loadAssignments = async () => {
    setLoading(true);
    try {
      const params = {};
      if (viewMode === "my") {
        params.assigneeId = CURRENT_USER.id;
      } else if (viewMode === "created") {
        params.assignerId = CURRENT_USER.id;
      }
      const data = await getAssignments(params);
      setAssignments(data);
      if (!selectedAssignment && data.length > 0) {
        handleSelectAssignment(data[0]);
      }
    } catch (error) {
      message.error("加载分派列表失败");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadDetailData = async (assignment) => {
    setDetailLoading(true);
    try {
      const [annos, evids, logs] = await Promise.all([
        getAnnotations({ clueId: assignment.clueId }),
        getEvidences({ clueId: assignment.clueId }),
        getWorkflowLogs({ clueId: assignment.clueId }),
      ]);
      setAnnotations(annos);
      setEvidences(evids);
      setWorkflowLogs(logs);
    } catch (error) {
      console.error("加载详情数据失败", error);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSelectAssignment = (assignment) => {
    setSelectedAssignment(assignment);
    loadDetailData(assignment);
  };

  const filteredAssignments = assignments.filter((a) => {
    const clueMatch =
      !searchText ||
      a.description?.includes(searchText) ||
      a.assigneeName?.includes(searchText) ||
      a.clueId?.includes(searchText);
    const statusMatch = statusFilter === "all" || a.status === statusFilter;
    return clueMatch && statusMatch;
  });

  const todoCount = assignments.filter(
    (a) => a.status === "preliminary_check" || a.status === "review_check",
  ).length;
  const doneCount = assignments.filter(
    (a) => a.status === "confirmed" || a.status === "dismissed",
  ).length;

  const getCurrentStepIndex = (status) => {
    const stepOrder = [
      "pending",
      "preliminary_check",
      "preliminary_done",
      "review_check",
      "review_done",
      "confirmed",
      "dismissed",
    ];
    const idx = stepOrder.indexOf(status);
    if (idx === -1) return 0;
    if (idx <= 1) return 0;
    if (idx <= 3) return 1;
    if (idx <= 4) return 2;
    return 3;
  };

  const getAvailableActions = (status) => {
    const actions = [];
    if (status === "preliminary_check") {
      actions.push({
        key: "submit_review",
        label: "提交复核",
        type: "primary",
        confirm: true,
      });
    }
    if (status === "preliminary_done") {
      actions.push({
        key: "review_start",
        label: "开始复核",
        type: "primary",
      });
    }
    if (status === "review_check") {
      actions.push({
        key: "confirm",
        label: "复核通过（确认嫌疑）",
        type: "primary",
        danger: false,
      });
      actions.push({
        key: "dismiss",
        label: "复核通过（排除嫌疑）",
        type: "default",
      });
    }
    if (status === "review_done") {
      actions.push({
        key: "final_confirm",
        label: "主管定性：确认围标",
        type: "primary",
        danger: true,
      });
      actions.push({
        key: "final_dismiss",
        label: "主管定性：排除嫌疑",
        type: "default",
      });
    }
    if (
      ["preliminary_done", "review_done", "confirmed", "dismissed"].includes(
        status,
      )
    ) {
      actions.push({
        key: "reopen",
        label: "退回重查",
        type: "default",
      });
    }
    return actions;
  };

  const handleOpenAssignModal = (clue = null) => {
    assignForm.resetFields();
    setAssigningClue(clue);
    if (clue) {
      assignForm.setFieldsValue({
        clueId: clue.clueId,
        clueType: clue.clueType,
        priority: "medium",
      });
    }
    setAssignModalVisible(true);
  };

  const handleAssignSubmit = async () => {
    try {
      const values = await assignForm.validateFields();
      const payload = {
        ...values,
        assignerId: CURRENT_USER.id,
        deadline: values.deadline
          ? values.deadline.endOf("day").toISOString()
          : null,
      };
      await createAssignment(payload);
      message.success("分派成功");
      setAssignModalVisible(false);
      loadAssignments();
    } catch (error) {
      if (error.errorFields) return;
      message.error("分派失败");
      console.error(error);
    }
  };

  const handleOpenAnnotationModal = () => {
    annotationForm.resetFields();
    annotationForm.setFieldsValue({ type: "note" });
    setAnnotationModalVisible(true);
  };

  const handleAnnotationSubmit = async () => {
    try {
      const values = await annotationForm.validateFields();
      await createAnnotation({
        ...values,
        clueId: selectedAssignment.clueId,
        clueType: selectedAssignment.clueType,
        userId: CURRENT_USER.id,
      });
      message.success("批注已添加");
      setAnnotationModalVisible(false);
      loadDetailData(selectedAssignment);
    } catch (error) {
      if (error.errorFields) return;
      message.error("添加批注失败");
      console.error(error);
    }
  };

  const handleOpenEvidenceModal = () => {
    evidenceForm.resetFields();
    setEvidenceModalVisible(true);
  };

  const handleEvidenceSubmit = async () => {
    try {
      const values = await evidenceForm.validateFields();
      const file = values.file?.file;
      await createEvidence({
        clueId: selectedAssignment.clueId,
        clueType: selectedAssignment.clueType,
        userId: CURRENT_USER.id,
        fileName: file?.name || values.fileName || "未命名文件",
        fileType: values.fileType || "other",
        fileSize: file?.size || 0,
        description: values.description,
        uploadUrl: file
          ? `/uploads/evidence/${encodeURIComponent(file.name)}`
          : "#",
      });
      message.success("佐证已上传");
      setEvidenceModalVisible(false);
      loadDetailData(selectedAssignment);
    } catch (error) {
      if (error.errorFields) return;
      message.error("上传佐证失败");
      console.error(error);
    }
  };

  const handleTransitionAction = (action) => {
    setPendingAction(action);
    transitionForm.resetFields();
    setTransitionModalVisible(true);
  };

  const handleTransitionSubmit = async () => {
    try {
      const values = await transitionForm.validateFields();
      const result = await transitionWorkflow(selectedAssignment.id, {
        action: pendingAction.key,
        userId: CURRENT_USER.id,
        remark: values.remark || "",
      });
      message.success("状态更新成功");
      setTransitionModalVisible(false);
      setSelectedAssignment(result);
      loadAssignments();
      loadDetailData(result);
    } catch (error) {
      if (error.errorFields) return;
      message.error(error.message || "状态更新失败");
      console.error(error);
    }
  };

  const getClueInfo = (clueId) => {
    return clues.find((c) => c.id === clueId);
  };

  const renderSidebar = () => (
    <Sider
      width={360}
      style={{ background: "#fff", borderRight: "1px solid #f0f0f0" }}
    >
      <div
        style={{
          padding: "16px 16px 12px",
          borderBottom: "1px solid #f0f0f0",
        }}
      >
        {onBack && (
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={onBack}
            style={{ marginBottom: 12, padding: 0 }}
          >
            返回线索列表
          </Button>
        )}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <Avatar size={40} style={{ backgroundColor: "#1890ff" }}>
            {CURRENT_USER.name.charAt(0)}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600 }}>{CURRENT_USER.name}</div>
            <div style={{ fontSize: 12, color: "#8c8c8c" }}>
              {CURRENT_USER.title} · {CURRENT_USER.department}
            </div>
          </div>
        </div>

        <Row gutter={8}>
          <Col span={8}>
            <Card size="small" className="stat-card-mini">
              <Statistic
                title="待办"
                value={todoCount}
                valueStyle={{ fontSize: 18, color: "#1890ff" }}
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small" className="stat-card-mini">
              <Statistic
                title="进行中"
                value={assignments.length - todoCount - doneCount}
                valueStyle={{ fontSize: 18, color: "#fa8c16" }}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small" className="stat-card-mini">
              <Statistic
                title="已完结"
                value={doneCount}
                valueStyle={{ fontSize: 18, color: "#52c41a" }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </div>

      <div
        style={{
          padding: "12px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid #f0f0f0",
        }}
      >
        <Radio.Group
          value={viewMode}
          onChange={(e) => setViewMode(e.target.value)}
          size="small"
        >
          <Radio.Button value="my">我负责的</Radio.Button>
          <Radio.Button value="created">我分派的</Radio.Button>
          <Radio.Button value="all">全部</Radio.Button>
        </Radio.Group>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          size="small"
          onClick={() => handleOpenAssignModal()}
        >
          新分派
        </Button>
      </div>

      <div style={{ padding: "12px 16px", borderBottom: "1px solid #f0f0f0" }}>
        <Space.Compact style={{ width: "100%" }}>
          <Search
            placeholder="搜索分派内容/核查人"
            allowClear
            onSearch={setSearchText}
            onChange={(e) => setSearchText(e.target.value)}
            prefix={<SearchOutlined />}
          />
        </Space.Compact>
        <Select
          value={statusFilter}
          onChange={setStatusFilter}
          style={{ width: "100%", marginTop: 8 }}
          size="small"
          options={[
            { value: "all", label: "全部状态" },
            { value: "preliminary_check", label: "初核中" },
            { value: "preliminary_done", label: "初核完成" },
            { value: "review_check", label: "复核中" },
            { value: "review_done", label: "复核完成" },
            { value: "confirmed", label: "确认围标" },
            { value: "dismissed", label: "排除嫌疑" },
          ]}
        />
      </div>

      <div style={{ overflow: "auto", height: "calc(100vh - 340px)" }}>
        <List
          loading={loading}
          dataSource={filteredAssignments}
          locale={{
            emptyText: (
              <Empty
                description="暂无分派任务"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            ),
          }}
          renderItem={(item) => (
            <List.Item
              key={item.id}
              onClick={() => handleSelectAssignment(item)}
              style={{
                cursor: "pointer",
                padding: "12px 16px",
                borderBottom: "1px solid #fafafa",
                background:
                  selectedAssignment?.id === item.id ? "#e6f7ff" : "transparent",
                borderLeft:
                  selectedAssignment?.id === item.id
                    ? "3px solid #1890ff"
                    : "3px solid transparent",
              }}
            >
              <List.Item.Meta
                avatar={
                  <Avatar
                    size="small"
                    style={{
                      backgroundColor:
                        item.priority === "high"
                          ? "#f5222d"
                          : item.priority === "medium"
                            ? "#fa8c16"
                            : "#1890ff",
                    }}
                  >
                    {item.assigneeName?.charAt(0)}
                  </Avatar>
                }
                title={
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight:
                          selectedAssignment?.id === item.id ? 600 : 500,
                      }}
                    >
                      {item.description || item.clueId}
                    </span>
                    <Tag
                      color={item.statusColor}
                      style={{ fontSize: 11, margin: 0 }}
                    >
                      {item.statusLabel}
                    </Tag>
                  </div>
                }
                description={
                  <div
                    style={{
                      fontSize: 12,
                      color: "#8c8c8c",
                      marginTop: 4,
                      display: "flex",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>
                      <Tag
                        color={item.clueType === "group" ? "purple" : "blue"}
                        style={{ fontSize: 11, marginRight: 4 }}
                      >
                        {item.clueType === "group" ? "团伙" : "关联"}
                      </Tag>
                      {item.assigneeName}
                    </span>
                    <span>
                      <Tag color={PRIORITY_COLORS[item.priority]} style={{ fontSize: 11 }}>
                        {PRIORITY_LABELS[item.priority]}
                      </Tag>
                    </span>
                  </div>
                }
              />
            </List.Item>
          )}
        />
      </div>
    </Sider>
  );

  const renderWorkflowSteps = () => {
    if (!selectedAssignment) return null;
    const currentStep = getCurrentStepIndex(selectedAssignment.status);
    const steps = [
      { title: "初核", description: "核查人进行初步核查" },
      { title: "初核完成", description: "提交复核" },
      { title: "复核", description: "复核人审核" },
      {
        title: "定性",
        description:
          selectedAssignment.status === "confirmed"
            ? "确认围标"
            : selectedAssignment.status === "dismissed"
              ? "排除嫌疑"
              : "主管定性",
      },
    ];
    return (
      <Steps
        current={currentStep}
        size="small"
        status={
          selectedAssignment.status === "dismissed" ? "finish" : "process"
        }
        items={steps}
      />
    );
  };

  const renderDetail = () => {
    if (!selectedAssignment) {
      return (
        <div
          style={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Empty description="请从左侧选择一个分派任务" />
        </div>
      );
    }

    const clueInfo = getClueInfo(selectedAssignment.clueId);
    const availableActions = getAvailableActions(selectedAssignment.status);
    const isFinished = ["confirmed", "dismissed"].includes(
      selectedAssignment.status,
    );

    return (
      <div style={{ padding: 24, height: "100%", overflow: "auto" }}>
        <Card
          loading={detailLoading}
          title={
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>
                <Tag
                  color={selectedAssignment.clueType === "group" ? "purple" : "blue"}
                  style={{ marginRight: 8 }}
                >
                  {selectedAssignment.clueType === "group" ? (
                    <TeamOutlined />
                  ) : (
                    <BranchesOutlined />
                  )}
                  {selectedAssignment.clueType === "group" ? "团伙线索" : "关联线索"}
                </Tag>
                {selectedAssignment.description || selectedAssignment.clueId}
              </span>
              <Space>
                <Tag color={PRIORITY_COLORS[selectedAssignment.priority]}>
                  {PRIORITY_LABELS[selectedAssignment.priority]}
                </Tag>
                <Tag color={selectedAssignment.statusColor}>
                  {selectedAssignment.statusLabel}
                </Tag>
              </Space>
            </div>
          }
          extra={
            <Space>
              {!isFinished && availableActions.length > 0 && (
                <Dropdown
                  menu={{
                    items: availableActions.map((a) => ({
                      key: a.key,
                      label: a.label,
                      danger: a.danger,
                      onClick: () => handleTransitionAction(a),
                    })),
                  }}
                >
                  <Button type="primary">
                    流转操作 <ArrowRightOutlined />
                  </Button>
                </Dropdown>
              )}
              <Button icon={<ReloadOutlined />} onClick={() => loadDetailData(selectedAssignment)}>
                刷新
              </Button>
            </Space>
          }
        >
          <div style={{ marginBottom: 24 }}>{renderWorkflowSteps()}</div>

          <Descriptions bordered column={2} size="small" style={{ marginBottom: 24 }}>
            <Descriptions.Item label="所属项目">
              {clueInfo?.projectName || "-"}
            </Descriptions.Item>
            <Descriptions.Item label="项目编号">
              {clueInfo?.projectNo || "-"}
            </Descriptions.Item>
            <Descriptions.Item label="核查人">
              <Avatar size="small" style={{ backgroundColor: "#1890ff", marginRight: 8 }}>
                {selectedAssignment.assigneeName?.charAt(0)}
              </Avatar>
              {selectedAssignment.assigneeName}
              <span style={{ color: "#8c8c8c", fontSize: 12, marginLeft: 8 }}>
                {selectedAssignment.assigneeTitle}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="分派人">
              {selectedAssignment.assignerName}
            </Descriptions.Item>
            <Descriptions.Item label="分派时间">
              {dayjs(selectedAssignment.createdAt).format("YYYY-MM-DD HH:mm")}
            </Descriptions.Item>
            <Descriptions.Item label="截止日期">
              {selectedAssignment.deadline
                ? dayjs(selectedAssignment.deadline).format("YYYY-MM-DD")
                : "-"}
            </Descriptions.Item>
            {clueInfo && (
              <Descriptions.Item label="风险等级" span={2}>
                <Tag
                  color={
                    clueInfo.riskLevel === "high"
                      ? "red"
                      : clueInfo.riskLevel === "medium"
                        ? "orange"
                        : "gold"
                  }
                >
                  {clueInfo.riskLabel}（{clueInfo.riskScore || clueInfo.avgRiskScore}分）
                </Tag>
              </Descriptions.Item>
            )}
          </Descriptions>

          <Tabs
            defaultActiveKey="annotations"
            items={[
              {
                key: "annotations",
                label: (
                  <span>
                    <MessageOutlined /> 核查批注（{annotations.length}）
                  </span>
                ),
                children: (
                  <div>
                    <div
                      style={{
                        marginBottom: 16,
                        display: "flex",
                        justifyContent: "flex-end",
                      }}
                    >
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={handleOpenAnnotationModal}
                      >
                        添加批注
                      </Button>
                    </div>
                    {annotations.length === 0 ? (
                      <Empty description="暂无批注" />
                    ) : (
                      <List
                        dataSource={annotations}
                        renderItem={(anno) => {
                          const cfg = ANNOTATION_TYPE_CONFIG[anno.type] || ANNOTATION_TYPE_CONFIG.note;
                          return (
                            <List.Item key={anno.id} style={{ padding: "12px 0", borderBottom: "1px solid #f0f0f0" }}>
                              <List.Item.Meta
                                avatar={
                                  <Avatar
                                    size="small"
                                    icon={<UserOutlined />}
                                    style={{ backgroundColor: "#1890ff" }}
                                  />
                                }
                                title={
                                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                    <span style={{ fontWeight: 500 }}>{anno.userName}</span>
                                    <Tag color={cfg.color} icon={cfg.icon}>
                                      {cfg.label}
                                    </Tag>
                                    <span style={{ fontSize: 12, color: "#8c8c8c" }}>
                                      {dayjs(anno.createdAt).format("YYYY-MM-DD HH:mm")}
                                    </span>
                                  </div>
                                }
                                description={
                                  <div style={{ whiteSpace: "pre-wrap", color: "#333", marginTop: 4 }}>
                                    {anno.content}
                                  </div>
                                }
                              />
                            </List.Item>
                          );
                        }}
                      />
                    )}
                  </div>
                ),
              },
              {
                key: "evidences",
                label: (
                  <span>
                    <PaperClipOutlined /> 佐证材料（{evidences.length}）
                  </span>
                ),
                children: (
                  <div>
                    <div
                      style={{
                        marginBottom: 16,
                        display: "flex",
                        justifyContent: "flex-end",
                      }}
                    >
                      <Button
                        type="primary"
                        icon={<UploadOutlined />}
                        onClick={handleOpenEvidenceModal}
                      >
                        上传佐证
                      </Button>
                    </div>
                    {evidences.length === 0 ? (
                      <Empty description="暂无佐证材料" />
                    ) : (
                      <Row gutter={[16, 16]}>
                        {evidences.map((evid) => {
                          const ft = FILE_TYPE_ICONS[evid.fileType] || FILE_TYPE_ICONS.other;
                          return (
                            <Col span={12} key={evid.id}>
                              <Card size="small" hoverable>
                                <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                                  <div
                                    style={{
                                      fontSize: 28,
                                      color: ft.color,
                                      marginTop: 4,
                                    }}
                                  >
                                    {ft.icon}
                                  </div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div
                                      style={{
                                        fontWeight: 500,
                                        marginBottom: 4,
                                        wordBreak: "break-all",
                                      }}
                                    >
                                      {evid.fileName}
                                    </div>
                                    <div style={{ fontSize: 12, color: "#8c8c8c", marginBottom: 4 }}>
                                      {formatFileSize(evid.fileSize)} · {evid.userName} ·{" "}
                                      {dayjs(evid.uploadedAt).format("MM-DD HH:mm")}
                                    </div>
                                    {evid.description && (
                                      <div
                                        style={{
                                          fontSize: 12,
                                          color: "#595959",
                                          lineHeight: 1.5,
                                        }}
                                      >
                                        {evid.description}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </Card>
                            </Col>
                          );
                        })}
                      </Row>
                    )}
                  </div>
                ),
              },
              {
                key: "logs",
                label: (
                  <span>
                    <ClockCircleOutlined /> 流转记录（{workflowLogs.length}）
                  </span>
                ),
                children:
                  workflowLogs.length === 0 ? (
                    <Empty description="暂无流转记录" />
                  ) : (
                    <Timeline
                      items={workflowLogs.map((log) => ({
                        color:
                          log.action === "confirm" || log.action === "final_confirm"
                            ? "red"
                            : log.action === "dismiss" || log.action === "final_dismiss"
                              ? "green"
                              : log.action === "reopen"
                                ? "orange"
                                : "blue",
                        children: (
                          <div>
                            <div style={{ marginBottom: 4 }}>
                              <span style={{ fontWeight: 500 }}>{log.userName}</span>
                              <span style={{ color: "#8c8c8c", fontSize: 12, marginLeft: 8 }}>
                                {dayjs(log.createdAt).format("YYYY-MM-DD HH:mm:ss")}
                              </span>
                            </div>
                            <div style={{ color: "#595959" }}>
                              <Tag
                                color={
                                  workflowConstants.WORKFLOW_STATUS_COLORS?.[log.toStatus] || "#999"
                                }
                              >
                                {workflowConstants.WORKFLOW_STATUS_LABELS?.[log.fromStatus] || log.fromStatus}
                              </Tag>
                              <ArrowRightOutlined style={{ margin: "0 8px", color: "#bfbfbf" }} />
                              <Tag
                                color={
                                  workflowConstants.WORKFLOW_STATUS_COLORS?.[log.toStatus] || "#999"
                                }
                              >
                                {workflowConstants.WORKFLOW_STATUS_LABELS?.[log.toStatus] || log.toStatus}
                              </Tag>
                            </div>
                            {log.remark && (
                              <div style={{ marginTop: 8, color: "#333" }}>
                                备注：{log.remark}
                              </div>
                            )}
                          </div>
                        ),
                      }))}
                    />
                  ),
              },
            ]}
          />
        </Card>
      </div>
    );
  };

  return (
    <Layout style={{ height: "100vh", background: "#f0f2f5" }}>
      {renderSidebar()}
      <Layout style={{ background: "#f0f2f5" }}>
        <Content style={{ background: "#f0f2f5", margin: 0 }}>
          {renderDetail()}
        </Content>
      </Layout>

      <Modal
        title="新分派任务"
        open={assignModalVisible}
        onCancel={() => setAssignModalVisible(false)}
        onOk={handleAssignSubmit}
        okText="确认分派"
        width={600}
      >
        <Form form={assignForm} layout="vertical">
          <Form.Item
            label="选择线索"
            name="clueId"
            rules={[{ required: true, message: "请选择要分派的线索" }]}
          >
            <Select
              showSearch
              placeholder="搜索并选择线索"
              optionFilterProp="label"
              options={clues.map((c) => ({
                value: c.id,
                label: `[${c.clueType === "group" ? "团伙" : "关联"}] ${c.projectName} - ${c.name || `${c.company1?.name}↔${c.company2?.name}`}`,
                clueType: c.clueType,
              }))}
              onChange={(val, option) => {
                assignForm.setFieldsValue({ clueType: option.clueType });
              }}
            />
          </Form.Item>
          <Form.Item name="clueType" hidden>
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="核查人"
                name="assigneeId"
                rules={[{ required: true, message: "请选择核查人" }]}
              >
                <Select placeholder="请选择核查人">
                  {investigators.map((inv) => (
                    <Option key={inv.id} value={inv.id}>
                      {inv.name} - {inv.title}（{inv.department}）
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="优先级" name="priority" rules={[{ required: true }]}>
                <Select>
                  <Option value="high">高优先级</Option>
                  <Option value="medium">中优先级</Option>
                  <Option value="low">低优先级</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="截止日期" name="deadline">
            <DatePicker style={{ width: "100%" }} placeholder="请选择截止日期" />
          </Form.Item>
          <Form.Item label="核查说明" name="description">
            <TextArea rows={3} placeholder="请输入核查要点和说明" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="添加批注"
        open={annotationModalVisible}
        onCancel={() => setAnnotationModalVisible(false)}
        onOk={handleAnnotationSubmit}
        okText="提交批注"
      >
        <Form form={annotationForm} layout="vertical">
          <Form.Item label="批注类型" name="type" rules={[{ required: true }]}>
            <Radio.Group>
              <Radio value="note">工作笔记</Radio>
              <Radio value="question">待解决问题</Radio>
              <Radio value="review">复核意见</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item
            label="批注内容"
            name="content"
            rules={[{ required: true, message: "请输入批注内容" }]}
          >
            <TextArea rows={5} placeholder="请详细描述您的批注内容..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="上传佐证材料"
        open={evidenceModalVisible}
        onCancel={() => setEvidenceModalVisible(false)}
        onOk={handleEvidenceSubmit}
        okText="提交上传"
      >
        <Form form={evidenceForm} layout="vertical">
          <Form.Item label="选择文件" name="file">
            <Upload beforeUpload={() => false} maxCount={1}>
              <Button icon={<UploadOutlined />}>选择文件</Button>
            </Upload>
          </Form.Item>
          <Row gutter={16}>
            <Col span={14}>
              <Form.Item label="文件名称" name="fileName">
                <Input placeholder="请输入或自动获取文件名" />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item label="文件类型" name="fileType">
                <Select>
                  <Option value="pdf">PDF文档</Option>
                  <Option value="image">图片</Option>
                  <Option value="excel">Excel表格</Option>
                  <Option value="other">其他</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="材料说明" name="description">
            <TextArea rows={3} placeholder="请简要描述佐证材料的内容..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={pendingAction?.label || "状态流转"}
        open={transitionModalVisible}
        onCancel={() => setTransitionModalVisible(false)}
        onOk={handleTransitionSubmit}
        okText="确认"
        okButtonProps={{ danger: pendingAction?.danger }}
      >
        <Form form={transitionForm} layout="vertical">
          <Form.Item label="流转备注" name="remark">
            <TextArea rows={3} placeholder="请输入流转备注（选填）" />
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
}

export default Workbench;
