import importlib.util
from pathlib import Path
import tempfile
import unittest
spec=importlib.util.spec_from_file_location('package',Path(__file__).resolve().parents[1]/'scripts/package.py')
package=importlib.util.module_from_spec(spec)
spec.loader.exec_module(package)
class PackageTests(unittest.TestCase):
    def test_collision(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'archive.zip'; p.write_bytes(b'old')
            with self.assertRaises(FileExistsError): package.pack(p)
            self.assertEqual(p.read_bytes(),b'old')
    def test_inside(self):
        with self.assertRaises(ValueError): package.pack(package.ROOT/'README.md')
    def test_output_symlink(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d); (p/'real').mkdir(); (p/'alias').symlink_to(p/'real',target_is_directory=True)
            with self.assertRaises(ValueError): package.pack(p/'alias'/'archive.zip')
            self.assertFalse((p/'real'/'archive.zip').exists())
    def test_source_symlink(self):
        oldroot,oldfiles=package.ROOT,package.FILES
        with tempfile.TemporaryDirectory() as d:
            p=Path(d); (p/'source').mkdir(); (p/'outside').write_text('private fake')
            (p/'source'/'alias').symlink_to(p,target_is_directory=True)
            try:
                package.ROOT=p/'source'; package.FILES=('alias/outside',)
                with self.assertRaises(ValueError): package.pack(p/'archive.zip')
                self.assertFalse((p/'archive.zip').exists())
            finally: package.ROOT,package.FILES=oldroot,oldfiles
if __name__=='__main__': unittest.main()
