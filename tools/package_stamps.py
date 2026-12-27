"""Package whole stamps from the verified CSV. Never scan or write player documents."""
from pathlib import Path, PurePosixPath
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import csv
import json
import sys
import zlib

base = Path(__file__).resolve().parents[1]
version = 'v1.4.2'
folder = base / f'tools/build/stamps-{version}'
public = '--public' in sys.argv
prefix = '' if public else '个人版'
regions = {'旧世界': 'The Old World', '新世界': 'The New World', '北极': 'The Arctic', '安贝沙': 'Enbesa'}


def dataset(name):
    data = (base / 'data' / (name + '.js')).read_text(encoding='utf-8')
    return json.loads(data.split('=', 1)[1].strip().rstrip(';'))


def package(csv_name, total, catalog, full=None):
    path = folder / (csv_name + '.csv')
    with path.open(encoding='utf-8-sig', newline='') as stream:
        rows = list(csv.reader(stream))[1:]
    assert len(rows) == total
    assert all(len(row) == 19 and row[0].isdecimal() for row in rows)
    inventory = {row[0]: row for row in rows}
    assert len(inventory) == total
    if full is None:
        assert inventory.keys() == catalog.keys()
    else:
        assert all(full[key] == row for key, row in inventory.items())
    assert [r[0] for r in rows if r[3] != '完整布局'] == ['6006']
    assert inventory['6006'][3] == '水坝配套，不含坝体' and inventory['6006'][7] == '22'
    contents = {}
    for row in rows:
        node = catalog[row[0]]
        assert node['r'] == row[2]
        # Preserve the previous CSV schema, while rejecting any multi-part or offset stamp.
        assert row[9:13] == ['1', '1', '0', '0'] and row[4:9] == row[13:18]
        width, height, area, objects, size = map(int, row[4:9])
        assert 0 < width <= 512 and 0 < height <= 512 and area == width * height
        assert objects > 0 and 24 <= size <= 6 * 1024 * 1024
        name = row[-1]
        p = PurePosixPath(name)
        assert not p.is_absolute() and len(p.parts) == 4 and p.parts[0] == 'stamps'
        assert p.parts[1] == regions[row[2]] and p.parts[2] == 'Atlas ' + node['kind']
        assert '..' not in p.parts and '\\' not in name and ':' not in name and not p.suffix
        assert p.name.startswith(row[0] + ' ') and name not in contents
        source = (folder / name).resolve()
        assert source.is_relative_to((folder / 'stamps').resolve())
        data = source.read_bytes()
        assert len(data) == size and zlib.decompress(data[-12:-4]) == b''
        assert len(zlib.decompress(data[:-12])) == int.from_bytes(data[-4:], 'little')
        contents[name] = data
    title = '335张图章' if total == 335 else '新增30张图章'
    output = folder / f'纪元1800-{prefix}{title}-{version}.zip'
    notice = '个人版含本机图纸的排法，请留在本机。\n' if not public else ''
    notice += f'纪元 1800 · {total} 张布局 · {total} 个图章文件 · {version}\n\n'
    notice += """1. 解压后，把 stamps 文件夹合并到系统文档中的 Anno 1800 文件夹。
   旧世界示例为 文档/Anno 1800/stamps/The Old World/Atlas 农田/
   新世界示例为 文档/Anno 1800/stamps/The New World/Atlas 能源水利/
   保留无扩展名文件和地区目录。不要嵌套两层 stamps，遇到同名文件先保留旧图章。
2. 如果游戏已经启动，请保存进度并重启游戏，在对应地区的图章菜单中选择分类。
3. 每张布局对应一个文件。图册默认整张导出。若地形受限，可在「导出 → 游戏图章」
   中手动开启分块，按需要调整外框、对象数和最长边，再导出或安装。
4. 矿场、油气井和海岸建筑要对准实际地形，铁轨另接石油港。
   马诺拉为「水坝配套，不含坝体」，含 1 座仓库、21 格道路。
5. 335 张全量包已含新增 30 张，二者选一个即可。
   已完成文件读回和坐标核对，尚未逐图在游戏里试放。

Merge stamps into Documents/Anno 1800. Preserve the filenames without extensions.
Restart the game and open the stamp menu in the matching region.
Each layout comes in one file. To split a large stamp, enable splitting in the app before export.
Manola contains access roads and a warehouse only. Placement depends on terrain and unlocks.
"""
    with ZipFile(output, 'w', compression=ZIP_DEFLATED, compresslevel=9) as z:
        z.writestr('使用说明.txt', notice.encode('utf-8'))
        z.write(path, '图章清单.csv')
        for name, data in sorted(contents.items()):
            z.writestr(name, data, compress_type=ZIP_STORED)
    with ZipFile(output) as z:
        assert z.testzip() is None and len(z.namelist()) == total + 2
        assert set(z.namelist()) == set(contents) | {'使用说明.txt', '图章清单.csv'}
        assert all(z.read(name) == data for name, data in contents.items())
    print(output.name, output.stat().st_size, 'bytes, verified', total, 'stamps')
    return inventory


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Run without -O to check all inputs.')
    data = dataset('CATALOG')
    stats = json.loads((folder / '核对.json').read_text(encoding='utf-8'))
    if public and (dataset('LOCAL_AD') or data['gallery'] or stats.get('containsPersonal', True)):
        raise ValueError('请在无个人图纸和参考图的构建目录中重新生成图章。')
    assert stats['default'] == stats['files'] == 335 and stats['split'] == 0
    assert stats['repaired'] == stats['repairedParts'] == 30
    catalog = {node['id']: node for node in data['nodes']}
    all_rows = package('图章清单', 335, catalog)
    if public:
        package('新增30张', 30, catalog, all_rows)
