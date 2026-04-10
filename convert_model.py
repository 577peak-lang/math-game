import trimesh
import os
import numpy as np
from fbxloader import FBXLoader

fbx_path = r"D:\opencode\小七的课堂\baimo\model\elsa_model.fbx"
output_dir = r"D:\opencode\小七的课堂\models"

os.makedirs(output_dir, exist_ok=True)

print("=== 开始转换艾莎模型 ===")
print("1. 加载 FBX 模型...")

try:
    # 使用 fbxloader 加载
    fbx = FBXLoader(fbx_path)
    print("   FBX 加载成功")
    
    print("2. 导出为 mesh...")
    mesh = fbx.export_trimesh()
    print("   Mesh 导出成功")
    
    # 检查 mesh 信息
    print("3. 检查模型信息...")
    print(f"   顶点数: {len(mesh.vertices)}")
    print(f"   面数: {len(mesh.faces)}")
    
    # 尝试加载纹理
    texture_dir = r"D:\opencode\小七的课堂\baimo\model"
    
    # 为每个材质创建简单的颜色（因为原始模型材质可能丢失）
    colors = []
    if len(mesh.faces) > 0:
        # 根据面分配颜色
        face_colors = np.random.randint(0, 3, len(mesh.faces))
        
        # 简单处理：根据位置区分不同部分
        # 身体部分（较高）- 蓝色
        # 头部 - 肤色
        # 头发 - 金色
        
        vertex_colors = np.ones((len(mesh.vertices), 4)) * 255
        vertex_colors[:, 3] = 255  # alpha
        
        for i, v in enumerate(mesh.vertices):
            if v[1] > 2.5:  # 头部位置
                vertex_colors[i] = [255, 224, 189, 255]  # 肤色
            elif v[1] > 1.5:  # 身体
                vertex_colors[i] = [79, 195, 247, 255]  # 蓝色
            else:  # 裙子
                vertex_colors[i] = [79, 195, 247, 255]  # 蓝色
            if v[1] > 3:  # 头发区域
                vertex_colors[i] = [255, 215, 0, 255]  # 金色
        
        mesh.visual = trimesh.visual.ColorVisuals(mesh=mesh, vertex_colors=vertex_colors)
    
    # 导出 GLB
    output_path = os.path.join(output_dir, "elsa.glb")
    mesh.export(output_path, file_type="glb")
    
    size = os.path.getsize(output_path) / (1024 * 1024)
    print(f"4. 导出成功!")
    print(f"   文件: {output_path}")
    print(f"   大小: {size:.2f} MB")
    print("=== 转换完成 ===")
    
except Exception as e:
    print(f"错误: {e}")
    import traceback
    traceback.print_exc()
