import React, { useState, useEffect } from "react";

// IndexedDB 操作封装
class DBService {
  constructor() {
    this.dbName = "userDB";
    this.storeName = "users";
    this.version = 1;
    this.db = null;
  }

  // 打开数据库连接
  open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      // 数据库版本升级或首次创建
      request.onupgradeneeded = (event) => {
        this.db = event.target.result;
        // 如果存储库不存在则创建
        if (!this.db.objectStoreNames.contains(this.storeName)) {
          // 创建存储库，以id为键
          this.db.createObjectStore(this.storeName, {
            keyPath: "id",
            autoIncrement: true,
          });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error("数据库打开失败:", event.target.error);
        reject(event.target.error);
      };
    });
  }

  // 新增数据
  add(data) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], "readwrite");
      const store = transaction.objectStore(this.storeName);
      const request = store.add(data);

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        console.error("新增失败:", request.error);
        reject(request.error);
      };
    });
  }

  // 查询所有数据
  getAll() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], "readonly");
      const store = transaction.objectStore(this.storeName);
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        console.error("查询失败:", request.error);
        reject(request.error);
      };
    });
  }

  // 根据ID查询单条数据
  getById(id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], "readonly");
      const store = transaction.objectStore(this.storeName);
      const request = store.get(id);

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        console.error("查询失败:", request.error);
        reject(request.error);
      };
    });
  }

  // 更新数据
  update(data) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], "readwrite");
      const store = transaction.objectStore(this.storeName);
      const request = store.put(data);

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        console.error("更新失败:", request.error);
        reject(request.error);
      };
    });
  }

  // 删除数据
  delete(id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], "readwrite");
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(id);

      request.onsuccess = () => {
        resolve(true);
      };

      request.onerror = () => {
        console.error("删除失败:", request.error);
        reject(request.error);
      };
    });
  }

  // 关闭数据库连接
  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

const IndexedDBExample = () => {
  const [dbService, setDbService] = useState(null);
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState({ name: "", age: "", email: "" });
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  // 初始化数据库
  useEffect(() => {
    const initDB = async () => {
      const service = new DBService();
      await service.open();
      setDbService(service);
      // 加载已有数据
      const data = await service.getAll();
      setUsers(data);
    };

    initDB().catch((err) => {
      setMessage(`初始化失败: ${err.message}`);
    });

    // 组件卸载时关闭数据库
    return () => {
      if (dbService) {
        dbService.close();
      }
    };
  }, []);

  // 处理表单输入变化
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // 新增或更新用户
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!dbService) return;

    try {
      if (editingId) {
        // 更新操作
        await dbService.update({ ...formData, id: editingId });
        setMessage("数据更新成功");
        setEditingId(null);
      } else {
        // 新增操作
        await dbService.add(formData);
        setMessage("数据添加成功");
      }

      // 重置表单并刷新列表
      setFormData({ name: "", age: "", email: "" });
      const updatedData = await dbService.getAll();
      setUsers(updatedData);
    } catch (err) {
      setMessage(`操作失败: ${err.message}`);
    }
  };

  // 编辑用户
  const handleEdit = async (id) => {
    if (!dbService) return;

    try {
      const user = await dbService.getById(id);
      setFormData(user);
      setEditingId(id);
      setMessage("");
    } catch (err) {
      setMessage(`加载失败: ${err.message}`);
    }
  };

  // 删除用户
  const handleDelete = async (id) => {
    if (!dbService || !window.confirm("确定要删除这条数据吗？")) return;

    try {
      await dbService.delete(id);
      setMessage("数据删除成功");
      const updatedData = await dbService.getAll();
      setUsers(updatedData);
    } catch (err) {
      setMessage(`删除失败: ${err.message}`);
    }
  };

  // 取消编辑
  const handleCancelEdit = () => {
    setFormData({ name: "", age: "", email: "" });
    setEditingId(null);
    setMessage("");
  };

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", padding: "20px" }}>
      <h2>IndexedDB 增删改查示例</h2>

      {message && (
        <div
          style={{
            padding: "10px",
            marginBottom: "15px",
            borderRadius: "4px",
            backgroundColor: message.includes("失败") ? "#ffebee" : "#e8f5e9",
            color: message.includes("失败") ? "#b71c1c" : "#2e7d32",
          }}
        >
          {message}
        </div>
      )}

      {/* 表单区域 */}
      <form
        onSubmit={handleSubmit}
        style={{
          marginBottom: "30px",
          padding: "20px",
          border: "1px solid #e0e0e0",
          borderRadius: "4px",
        }}
      >
        <h3>{editingId ? "编辑用户" : "添加用户"}</h3>

        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", marginBottom: "5px" }}>姓名:</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            required
            style={{
              width: "100%",
              padding: "8px",
              borderRadius: "4px",
              border: "1px solid #ccc",
            }}
          />
        </div>

        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", marginBottom: "5px" }}>年龄:</label>
          <input
            type="number"
            name="age"
            value={formData.age}
            onChange={handleInputChange}
            required
            style={{
              width: "100%",
              padding: "8px",
              borderRadius: "4px",
              border: "1px solid #ccc",
            }}
          />
        </div>

        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", marginBottom: "5px" }}>邮箱:</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            required
            style={{
              width: "100%",
              padding: "8px",
              borderRadius: "4px",
              border: "1px solid #ccc",
            }}
          />
        </div>

        <div>
          <button
            type="submit"
            style={{
              padding: "8px 16px",
              backgroundColor: "#4285f4",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              marginRight: "10px",
            }}
          >
            {editingId ? "更新" : "添加"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              style={{
                padding: "8px 16px",
                backgroundColor: "#f5f5f5",
                color: "#333",
                border: "1px solid #ddd",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              取消
            </button>
          )}
        </div>
      </form>

      {/* 数据列表 */}
      <div>
        <h3>用户列表</h3>
        {users.length === 0 ? (
          <p>暂无数据</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ backgroundColor: "#f5f5f5" }}>
                <th style={{ border: "1px solid #ddd", padding: "12px" }}>
                  ID
                </th>
                <th style={{ border: "1px solid #ddd", padding: "12px" }}>
                  姓名
                </th>
                <th style={{ border: "1px solid #ddd", padding: "12px" }}>
                  年龄
                </th>
                <th style={{ border: "1px solid #ddd", padding: "12px" }}>
                  邮箱
                </th>
                <th style={{ border: "1px solid #ddd", padding: "12px" }}>
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} style={{ textAlign: "center" }}>
                  <td style={{ border: "1px solid #ddd", padding: "12px" }}>
                    {user.id}
                  </td>
                  <td style={{ border: "1px solid #ddd", padding: "12px" }}>
                    {user.name}
                  </td>
                  <td style={{ border: "1px solid #ddd", padding: "12px" }}>
                    {user.age}
                  </td>
                  <td style={{ border: "1px solid #ddd", padding: "12px" }}>
                    {user.email}
                  </td>
                  <td style={{ border: "1px solid #ddd", padding: "12px" }}>
                    <button
                      onClick={() => handleEdit(user.id)}
                      style={{
                        marginRight: "5px",
                        padding: "4px 8px",
                        backgroundColor: "#2196f3",
                        color: "white",
                        border: "none",
                        borderRadius: "2px",
                        cursor: "pointer",
                      }}
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => handleDelete(user.id)}
                      style={{
                        padding: "4px 8px",
                        backgroundColor: "#f44336",
                        color: "white",
                        border: "none",
                        borderRadius: "2px",
                        cursor: "pointer",
                      }}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default IndexedDBExample;
