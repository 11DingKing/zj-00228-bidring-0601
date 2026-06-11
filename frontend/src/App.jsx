import React, { useState } from "react";
import { Layout, Menu, Breadcrumb } from "antd";
import {
  ProjectOutlined,
  AlertOutlined,
  ApartmentOutlined,
} from "@ant-design/icons";
import ProjectList from "./pages/ProjectList.jsx";
import ProjectDetail from "./pages/ProjectDetail.jsx";
import "./index.css";

const { Header, Content, Sider } = Layout;

function App() {
  const [currentPage, setCurrentPage] = useState("projects");
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [selectedProjectName, setSelectedProjectName] = useState("");

  const handleViewProject = (project) => {
    setSelectedProjectId(project.id);
    setSelectedProjectName(project.name);
    setCurrentPage("projectDetail");
  };

  const handleBack = () => {
    setCurrentPage("projects");
    setSelectedProjectId(null);
    setSelectedProjectName("");
  };

  const renderContent = () => {
    switch (currentPage) {
      case "projects":
        return <ProjectList onViewProject={handleViewProject} />;
      case "projectDetail":
        return (
          <ProjectDetail
            projectId={selectedProjectId}
            projectName={selectedProjectName}
            onBack={handleBack}
          />
        );
      default:
        return <ProjectList onViewProject={handleViewProject} />;
    }
  };

  const renderBreadcrumb = () => {
    const items = [
      {
        title: (
          <span onClick={handleBack} className="breadcrumb-link">
            首页
          </span>
        ),
      },
    ];

    if (currentPage === "projects") {
      items.push({ title: "招标项目列表" });
    } else if (currentPage === "projectDetail") {
      items.push({
        title: (
          <span onClick={handleBack} className="breadcrumb-link">
            招标项目列表
          </span>
        ),
      });
      items.push({ title: selectedProjectName });
    }

    return <Breadcrumb items={items} />;
  };

  const menuItems = [
    {
      key: "projects",
      icon: <ProjectOutlined />,
      label: "招标项目",
      onClick: () => {
        setCurrentPage("projects");
        setSelectedProjectId(null);
      },
    },
    {
      key: "clues",
      icon: <AlertOutlined />,
      label: "围标线索",
      disabled: true,
    },
    {
      key: "companies",
      icon: <ApartmentOutlined />,
      label: "企业档案",
      disabled: true,
    },
  ];

  return (
    <Layout className="app-container">
      <Header className="app-header">
        <h1 className="app-title">
          <AlertOutlined style={{ marginRight: 12 }} />
          医药采购招投标围标串标检测系统
        </h1>
      </Header>
      <Layout>
        <Sider width={200} style={{ background: "#fff" }}>
          <Menu
            mode="inline"
            selectedKeys={[
              currentPage === "projectDetail" ? "projects" : currentPage,
            ]}
            style={{ height: "100%", borderRight: 0, paddingTop: 16 }}
            items={menuItems}
          />
        </Sider>
        <Layout style={{ padding: "24px" }}>
          {renderBreadcrumb()}
          <Content
            style={{
              padding: 24,
              margin: 0,
              minHeight: 280,
              background: "#f0f2f5",
            }}
          >
            {renderContent()}
          </Content>
        </Layout>
      </Layout>
    </Layout>
  );
}

export default App;
